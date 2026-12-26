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
 if(/\.zip$/i.test(file.name)){
  if(file.size>40*1024*1024)throw Error("ZIP muito grande.");
  const {default:JSZip}=await import("jszip");
  const zip=await JSZip.loadAsync(file);
  const entries=Object.values(zip.files).filter(v=>!v.dir&&/\.gba$/i.test(v.name));
  if(entries.length!==1)throw Error("O ZIP deve conter exatamente um jogo GBA.");
  const entry=entries[0]!;
  const chunks:Uint8Array[]=[];let size=0;
  await new Promise<void>((resolve,reject)=>{const stream=entry.internalStream("uint8array");stream.on("data",chunk=>{size+=chunk.byteLength;if(size>32*1024*1024){stream.pause();reject(Error("Jogo descompactado muito grande."));return;}chunks.push(chunk);});stream.on("error",reject);stream.on("end",()=>resolve());stream.resume();});
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  file=new File([bytes],entry.name.split("/").pop()||"jogo.gba");
 }
 if(!/\.gba$/i.test(file.name)||file.size<192||file.size>32*1024*1024)throw Error("Selecione um arquivo GBA de até 32 MB.");
 const bytes=new Uint8Array(await file.slice(0,192).arrayBuffer());
 if(bytes[178]!==0x96)throw Error("Cabeçalho GBA inválido.");
 const data=await file.arrayBuffer();
 const hash=await crypto.subtle.digest("SHA-256",data);
 const id=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
 await transaction(key,"readwrite",s=>s.put({id,name:file.name.replace(/\.gba$/i,""),rom:new Blob([data])}));
}
