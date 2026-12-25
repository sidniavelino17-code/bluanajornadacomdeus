export type RetroGame={id:string;name:string;rom:Blob};
function openLibrary(key:string):Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("bluana-retro:"+key,1);
  req.onupgradeneeded=()=>req.result.createObjectStore("games",{keyPath:"id"});
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function transaction<T>(key:string,mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await openLibrary(key);
 try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction("games",mode);const req=run(tx.objectStore("games"));
  tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });}finally{db.close();}
}
export const listGames=(key:string)=>transaction<RetroGame[]>(key,"readonly",s=>s.getAll());
export const removeGame=(key:string,id:string)=>transaction(key,"readwrite",s=>s.delete(id));
export async function importGame(key:string,file:File){
 if(!/\.gba$/i.test(file.name)||file.size<192||file.size>32*1024*1024)throw Error("Selecione um arquivo GBA de até 32 MB.");
 const bytes=new Uint8Array(await file.slice(0,192).arrayBuffer());
 if(bytes[178]!==0x96)throw Error("Cabeçalho GBA inválido.");
 const hash=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
 const id=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
 await transaction(key,"readwrite",s=>s.put({id,name:file.name.replace(/\.gba$/i,""),rom:file}));
}
