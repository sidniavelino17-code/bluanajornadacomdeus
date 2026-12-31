import {combineCatalog} from "@/lib/studio-policy";
import {createContext,useContext,useMemo,useEffect,useRef,useState,type ReactNode} from "react";
import {archive,empty,type Archive,type Item} from "@/lib/studio";
import {catalogRequest} from "@/lib/studio.functions";

function disk(id:string,value?:Archive){
 return new Promise<Archive>((resolve,reject)=>{
  const req=indexedDB.open("bluana-studio-v1",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("library");
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   try{
    const tx=db.transaction("library",value?"readwrite":"readonly");
    const store=tx.objectStore("library");
    const op=value?store.put(value,id):store.get(id);
    tx.onabort=()=>reject(tx.error);
    tx.oncomplete=()=>{try{resolve(value??archive.parse(op.result??empty()))}catch(e){reject(e)}};
   }catch(e){reject(e)}finally{db.close()}
  };
 });
}
function useLibrary(id:string){
 const [a,set]=useState(empty);
 const [ready,loaded]=useState(false);
 const [status,report]=useState("Abrindo acervo…");
 const [official,update]=useState<{items:Item[];admin:boolean;revision:string}|null>(null);
 const [offline,failure]=useState(false);
 const seq=useRef(0);
 const latest=useRef(a);
 const queue=useRef(Promise.resolve());
 useEffect(()=>{
  let live=true;
  disk(id).then(v=>{if(live){latest.current=v;set(v);loaded(true);report("")}}).catch(()=>report("Não foi possível abrir o armazenamento local."));
  function refresh(){
   window.removeEventListener("online",refresh);
   catalogRequest({data:{}}).then(r=>{
    if(live){update(r);failure(false)}
   }).catch(()=>{
    if(live){failure(true);window.addEventListener("online",refresh)}
   });
  }
  refresh();
  return ()=>{live=false;window.removeEventListener("online",refresh)};
 },[id]);
 function save(fn:(a:Archive)=>Archive){
  if(!ready)return;
  const next=fn(latest.current);
  const n=++seq.current;
  latest.current=next;set(next);report("Salvando…");
  queue.current=queue.current.then(async()=>{
   if(n!==seq.current)return;
   try{await disk(id,next);if(n===seq.current)report("Salvo neste navegador")}
   catch{if(n===seq.current)report("Falha ao salvar. Exporte um backup antes de sair.")}
  });
 }
 const all=useMemo(()=>combineCatalog(a.items,official?.items??[]),[a.items,official]);
 return {accountId:id,a,all,save,status,ready,official,update,offline};
}
const Context=createContext<ReturnType<typeof useLibrary>|null>(null);
export function StudioProvider({id,children}:{id:string;children:ReactNode}){
 const value=useLibrary(id);
 return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useStudio(){return useContext(Context)!}
