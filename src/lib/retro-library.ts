export type RetroGame = { id: string; name: string; rom: Blob };
const maxGame = 32 * 1024 * 1024;
const maxArchive = 40 * 1024 * 1024;

function openLibrary(key: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("bluana-retro:" + key, 2);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("games")) req.result.createObjectStore("games", { keyPath: "id" });
      req.result.createObjectStore("saves");
    };
    req.onblocked = () => reject(Error("Feche as outras abas do BluAna e tente de novo."));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function transaction<T>(key: string, mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>, store = "games"): Promise<T> {
  const db = await openLibrary(key);
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = run(tx.objectStore(store));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const listGames = (key: string) => transaction<RetroGame[]>(key, "readonly", s => s.getAll());
export const removeGame = (key: string, id: string) => transaction(key, "readwrite", s => s.delete(id));

async function unpack(file: File) {
  if (file.size > maxArchive) throw Error("ZIP acima do limite de 40 MB.");
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(file).catch(() => {
    throw Error("Não foi possível abrir o ZIP. Use um arquivo válido e sem senha.");
  });
  const entries = Object.values(zip.files).filter(v => !v.dir && /\.gba$/i.test(v.name));
  const [entry] = entries;
  if (!entry || entries.length !== 1) throw Error("O ZIP deve conter exatamente um jogo GBA.");
  // Limit actual output as it arrives, regardless of the size advertised by the ZIP.
  const chunks: ArrayBuffer[] = [];
  let size = 0;
  await new Promise<void>((resolve, reject) => {
    const stream = entry.internalStream("uint8array");
    stream.on("data", chunk => {
      size += chunk.byteLength;
      if (size > maxGame) {
        stream.pause();
        reject(Error("Jogo descompactado acima do limite de 32 MB."));
        return;
      }
      chunks.push(new Uint8Array(chunk).buffer);
    });
    stream.on("error", () => reject(Error("Não foi possível extrair o jogo deste ZIP.")));
    stream.on("end", () => resolve());
    stream.resume();
  });
  return new File(chunks, entry.name.split("/").pop() || "jogo.gba");
}

export async function importGame(key: string, source: File) {
  const file = /\.zip$/i.test(source.name) ? await unpack(source) : source;
  if (!/\.gba$/i.test(file.name) || file.size < 192 || file.size > maxGame) {
    throw Error("Selecione um arquivo GBA de até 32 MB.");
  }
  const data = await file.arrayBuffer();
  if (new Uint8Array(data)[0xb2] !== 0x96) throw Error("Cabeçalho GBA inválido.");
  const hash = await crypto.subtle.digest("SHA-256", data);
  const id = Array.from(new Uint8Array(hash), v => v.toString(16).padStart(2, "0")).join("");
  const name = file.name.replace(/\.gba$/i, "") || "Jogo GBA";
  // Copy bytes so a later rename/removal of the original file cannot break the library.
  await transaction(key, "readwrite", s => s.put({ id, name, rom: new Blob([data]) }));
}

export type CartridgeSave = { state: Uint8Array; bytes: Uint8Array };

export const readSave = (key: string, id: string) =>
  transaction<CartridgeSave | undefined>(key, "readonly", s => s.get(id), "saves");

export const writeSave = (key: string, id: string, save: CartridgeSave) =>
  transaction(key, "readwrite", s => s.put(save, id), "saves");
