import { supabase } from "@/integrations/supabase/client";

import {
  BUCKET,
  currentUserId,
  loadAllSermons,
  loadBibleProgress,
  restoreBibleProgress,
  restoreSermons,
  loadPrayerBackgrounds,
  restorePrayerBackgrounds,
  type Sermon,
  type SetlistItem,
  type SlotItem,
  type Song,
} from "./library";
import { parseSermons } from "./sermons";
import { parsePrayerBackgrounds, type PrayerBackground } from './prayer-backgrounds';

interface BackupData {
  app: "bluana";
  version: 1;
  createdAt: string;
  userId: string;
  songs: Song[];
  slotItems: SlotItem[];
  setlistItems: SetlistItem[];
  bibleProgress?: import("./bible").BibleProgress;
  sermons?: Sermon[];
  prayerBackgrounds?: PrayerBackground[];
}

type Progress = (message: string) => void;

async function loadZip() {
  return (await import("jszip")).default;
}

async function allRows<T>(read:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>){
 const result:T[]=[];
 for(;;){
   const page=await read(result.length,result.length+499);
   if(page.error||!page.data)throw new Error("Não foi possível conferir todos os dados da biblioteca.");
   if(!page.data.length)return result;
   result.push(...page.data);
 }
}

export async function createBackup(onProgress: Progress): Promise<Blob> {
  const uid = await currentUserId();
  const JSZip = await loadZip();
  const zip = new JSZip();

  const [songs, slots, setlist, bibleProgress, sermons, prayerBackgrounds] = await Promise.all([
    allRows<Song>((from,to)=>supabase.from("songs").select("*").eq("user_id",uid).order("id").range(from,to)),
    allRows<SlotItem>((from,to)=>supabase.from("slot_items").select("*").eq("user_id",uid).order("id").range(from,to)),
    allRows<SetlistItem>((from,to)=>supabase.from("setlist_items").select("*").eq("user_id",uid).order("id").range(from,to)),
    loadBibleProgress(),
    loadAllSermons(),
    loadPrayerBackgrounds(),
  ]);
  if (await currentUserId() !== uid) {
    throw new Error("Não foi possível ler a biblioteca.");
  }

  const data: BackupData = {
    app: "bluana",
    version: 1,
    createdAt: new Date().toISOString(),
    userId: uid,
    songs,
    slotItems: slots,
    setlistItems: setlist,
    bibleProgress,
    sermons,
    prayerBackgrounds,
  };
  zip.file("dados.json", JSON.stringify(data, null, 2));

  const paths = [...new Set([...data.songs
    .flatMap((s) => [s.audio_path, s.backing_path, s.chorus_path])
    .filter((p): p is string => !!p), ...prayerBackgrounds.map(b => b.audio_path)])];
  let done = 0;
  for (const path of paths) {
    onProgress(`Copiando arquivos de áudio (${done + 1} de ${paths.length})…`);
    const { data: blob, error } = await supabase.storage.from(BUCKET).download(path);
    if (error || !blob) throw new Error("Não foi possível copiar um dos arquivos de áudio.");
    zip.file(`arquivos/${path}`, blob);
    done += 1;
  }

  onProgress("Finalizando o arquivo de backup…");
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}

export async function restoreBackup(file: File, onProgress: Progress): Promise<number> {
  const uid = await currentUserId();
  const JSZip = await loadZip();
  const zip = await JSZip.loadAsync(file, {checkCRC32:true});
  const json = await zip.file("dados.json")?.async("string");
  if (!json) throw new Error("Este arquivo não é um backup do Bluana.");
  const data = JSON.parse(json) as BackupData;
  if (data?.app !== "bluana" || !Array.isArray(data.songs) || !Array.isArray(data.slotItems) || !Array.isArray(data.setlistItems)) {
    throw new Error("Este arquivo não é um backup do Bluana.");
  }

  // Validate Bible data before restoring any files or rows. Old backups omit this field.
  const { parseBibleProgress } = await import("./bible");
  const bibleProgress =
    data.bibleProgress === undefined ? undefined : parseBibleProgress(data.bibleProgress);
  // Old backups have no messages; newer ones are validated before any row or file changes.
  const sermons = data.sermons === undefined ? undefined : parseSermons(data.sermons);
  const prayerBackgrounds = data.prayerBackgrounds === undefined ? undefined : parsePrayerBackgrounds(data.prayerBackgrounds);

  const ids=new Set<string>();
  for(const song of data.songs){
    if(!song || typeof song.id!=="string" || !song.id || ids.has(song.id) || typeof song.title!=="string" || !Array.isArray(song.meetings))
      throw new Error("Cadastro inválido ou repetido no backup.");
    ids.add(song.id);
  }
  for(const row of [...data.slotItems,...data.setlistItems]){
    if(!row||!ids.has(row.song_id)||!row.meeting_id||!Number.isInteger(row.position))
      throw new Error("O backup contém uma referência de reunião inválida.");
  }
  if(data.slotItems.some(row=>!row.category_id))throw new Error("Categoria ausente no backup.");
  const paths=[...data.songs.flatMap(s=>[s.audio_path,s.backing_path,s.chorus_path]),...(prayerBackgrounds??[]).map(b=>b.audio_path)];
  for(const path of paths){
    if(path!=null&&(typeof path!=="string"||!path||!zip.file("arquivos/"+path)))
      throw new Error("Backup incompleto. Falta um arquivo de áudio. A restauração não foi iniciada.");
  }
  const sameAccount = data.userId === uid;
  const idMap = new Map<string, string>();

  const restoreFile = async (oldPath: string | null): Promise<string | null> => {
    if (!oldPath) return null;
    const entry = zip.file(`arquivos/${oldPath}`);
    if (!entry) throw new Error("O áudio não foi encontrado no backup.");
    const name = oldPath.split("/").pop() ?? `${crypto.randomUUID()}.mp3`;
    const newPath = `${uid}/${name}`;
    const blob = await entry.async("blob");
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(newPath, blob, { upsert: true, contentType: "audio/mpeg" });
    if (error) throw new Error("Não foi possível restaurar um dos arquivos de áudio.");
    return newPath;
  };

  let done = 0;
  for (const song of data.songs) {
    onProgress(`Restaurando músicas (${done + 1} de ${data.songs.length})…`);
    const id = sameAccount ? song.id : crypto.randomUUID();
    idMap.set(song.id, id);
    const audio_path = await restoreFile(song.audio_path);
    const backing_path = await restoreFile(song.backing_path);
    const chorus_path = await restoreFile(song.chorus_path ?? null);
    const { error } = await supabase.from("songs").upsert({
      id,
      title: song.title,
      artist: song.artist,
      lyrics: song.lyrics,
      meetings: song.meetings,
      category: song.category,
      notes: song.notes,
      audio_path,
      backing_path,
      chorus_path,
    });
    if (error) throw new Error(`Não foi possível restaurar "${song.title}".`);
    done += 1;
  }

  onProgress("Restaurando a organização das reuniões…");
  if(await currentUserId()!==uid)throw new Error("A conta mudou. Confira a biblioteca.");
  const [oldSlots,oldSets]=await Promise.all([
    allRows<{id:string}>((from,to)=>supabase.from("slot_items").select("id").eq("user_id",uid).order("id").range(from,to)),
    allRows<{id:string}>((from,to)=>supabase.from("setlist_items").select("id").eq("user_id",uid).order("id").range(from,to)),
  ]);
  const slotRows = data.slotItems.flatMap((s) => {
    const song_id = idMap.get(s.song_id);
    return song_id
      ? [{ meeting_id: s.meeting_id, category_id: s.category_id, song_id, position: s.position }]
      : [];
  });
  const setRows = data.setlistItems.flatMap((s) => {
    const song_id = idMap.get(s.song_id);
    return song_id ? [{ meeting_id: s.meeting_id, song_id, position: s.position }] : [];
  });
  if (slotRows.length) {
    const { error } = await supabase.from("slot_items").insert(slotRows);
    if (error) throw new Error("Não foi possível restaurar as categorias.");
  }
  if (setRows.length) {
    const { error } = await supabase.from("setlist_items").insert(setRows);
    if (error) throw new Error("Não foi possível restaurar os roteiros.");
  }
  // Remove somente os registros anteriores e só após inserir as duas listas.
  for(const [table,rows] of [["slot_items",oldSlots],["setlist_items",oldSets]] as const){
    for(let offset=0;offset<rows.length;offset+=80){
      const result=await supabase.from(table).delete().eq("user_id",uid).in("id",rows.slice(offset,offset+80).map(r=>r.id));
      if(result.error)throw new Error("Os novos itens foram salvos. Confira se ficaram itens repetidos na agenda.");
    }
  }
  if (bibleProgress) {
    onProgress("Restaurando o progresso bíblico…");
    await restoreBibleProgress(bibleProgress);
  }
  if (sermons) {
    onProgress("Restaurando mensagens e esboços…");
    await restoreSermons(sermons, sameAccount);
  }
  if (prayerBackgrounds) {
    onProgress('Restaurando fundos rápidos…');
    const existing = await loadPrayerBackgrounds();
    const restored: PrayerBackground[] = [];
    for (const background of prayerBackgrounds) {
      if (existing.some(b => b.kind === background.kind)) continue;
      const audio_path = await restoreFile(background.audio_path);
      if (!audio_path) throw new Error('O backup não contém um dos fundos rápidos.');
      restored.push({ ...background, user_id: uid, audio_path });
    }
    await restorePrayerBackgrounds(restored);
  }
  return data.songs.length;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
