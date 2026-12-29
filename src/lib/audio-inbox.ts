export type Entry = { id: string; owner: string; file: File; created: number; shareId?: string; expires?: number };
export const pendingKey = "bluana:audio:entrada";
export const ticketPattern = /^entrada-([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}|falha|invalido)$/;

export function audioTitle(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/_/g, " ").trim() || name;
}

export function allowed(file: Pick<File, "size" | "name" | "type">, mb: number) {
  return file.size > 0 && file.size <= mb * 1024 * 1024 &&
    (/^audio\//i.test(file.type) || /\.(mp3|wav|m4a|aac|ogg|flac|webm|opus)$/i.test(file.name));
}

export function inbox(user: string, action: { add?: File[]; ticket?: string; remove?: string | string[]; localParts?:boolean; archive?:{id:string;title:string;part:string}[] } = {}) {
  const owner = (action.localParts?"parts:":"user:") + user;
  return new Promise<Entry[]>((resolve, reject) => {
    const open = indexedDB.open("bluana-audio-inbox", 1);
    open.onupgradeneeded = () => {
      const store = open.result.createObjectStore("files", { keyPath: "id" });
      store.createIndex("owner", "owner");
      store.createIndex("expires", "expires");
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("files", "readwrite");
      const store = tx.objectStore("files");
      let result: Entry[] = [];
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      const now = Date.now();
      const expired = store.index("expires").getAllKeys(IDBKeyRange.upperBound(now));
      expired.onsuccess = () => {
        expired.result.forEach(key => store.delete(key));
        for (const file of action.add ?? []) {
          store.add({ id: crypto.randomUUID(), owner, file, created: now });
        }
        function read() {
          const list = store.index("owner").getAll(owner);
          list.onsuccess = () => {
            const entries: Entry[] = list.result;
            const removed = new Set(Array.isArray(action.remove) ? action.remove : [action.remove]);
            for (const entry of entries) if (removed.has(entry.id)) store.delete(entry.id);
            result = entries.filter(x => !removed.has(x.id)).sort((a,b) => b.created - a.created);
          };
        }
        for(const target of action.archive??[]){
          const request=store.get(target.id);
          request.onsuccess=()=>{
            const entry=request.result;
            if(!entry || entry.owner!=="user:"+user){tx.abort();return;}
            store.put({...entry,owner:"parts:"+user,title:target.title,part:target.part});
          };
        }
        if (action.ticket) {
          const incoming = store.index("owner").getAll("pending:" + action.ticket);
          incoming.onsuccess = () => {
            for (const entry of incoming.result as Entry[]) {
              delete entry.expires;
              store.put({ ...entry, owner, shareId: action.ticket });
            }
            read();
          };
        } else read();
      };
      db.close();
    };
  });
}

export function sharedSelection(rows: Entry[], ticket: string) {
  return new Set(rows.filter(row => row.shareId === ticket).map(row => row.id));
}
