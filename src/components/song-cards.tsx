import {useContext,useMemo} from "react";
import {LibraryFeed} from "./library-feed";
import {useState,useEffect} from "react";
import {cards,type LocalTrack,type CatalogItem,type Edit} from "@/lib/song-cards";
import {parts,normalize,identify,type Part} from "@/lib/song-parts";
import {allowed,inbox} from "@/lib/audio-inbox";
import {MAX_AUDIO_MB} from "@/lib/library";
import {archiveTracks,localTracks} from "@/lib/local-parts";
import {cue,type Preference} from "@/lib/audio-smart";
import {options} from "@/lib/audio-batch";
import {LIBRARY_MEETINGS} from "@/lib/meetings";
import {PartButtons} from "./part-buttons";

const field="w-full min-w-0 rounded-xl border bg-card p-2 min-h-11";
function read<T,>(name:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(name)??"null")??fallback;}catch{return fallback;}
}
export function SongCards({user,items,query,remove,rename,known,busy,changed}:{
 user:string;items:CatalogItem[];query:string;remove:(link:string)=>void;rename:(link:string,title:string,part?:Part)=>void;known:Set<string>;busy:boolean;changed?:()=>void;
}){
 const storage="bluana:fichas:"+user;
 const [edits,setEdits]=useState<Record<string,Edit>>(()=>read(storage,{}));
 const [history,learn]=useState<Preference[]>(()=>read(storage+":regras",[]));
 const [files,setFiles]=useState<LocalTrack[]>([]);
 const [filter,choose]=useState("");
 const [status,say]=useState("");
 const [saving,lock]=useState(false);
 const [limit,more]=useState(20);
 useEffect(()=>{
   let live=true;
   function refresh(){if(typeof indexedDB!=="undefined")void localTracks(user).then(list=>{if(live)setFiles(list);}).catch(()=>{if(live)say("Não foi possível abrir os arquivos locais.");});}
   refresh();window.addEventListener("bluana-parts",refresh);
   return ()=>{live=false;window.removeEventListener("bluana-parts",refresh);};
 },[user]);
 const publish=useContext(LibraryFeed);
 const list=useMemo(()=>cards(items,files,edits,history),[items,files,edits,history]);
 useEffect(()=>{publish?.({user,groups:list});},[user,list,publish]);
 const shown=list.filter(g=>(!filter||g.meeting===filter)&&g.id.includes(normalize(query)));
 function patch(group:typeof list[number],value:Edit){
   const next={...edits,[group.id]:{...edits[group.id],...value}};
   try{
    localStorage.setItem(storage,JSON.stringify(next));setEdits(next);
    const tag=cue(group.title+".mp3");
    if(tag && value.category && group.meeting){
      const rule:Preference={cue:tag,meeting:group.meeting,category:value.category,variant:"voz"};
      const rules=[rule,...history.filter(p=>p.cue!==tag)].slice(0,20);
      localStorage.setItem(storage+":regras",JSON.stringify(rules));learn(rules);
    }
    say("Ficha atualizada neste aparelho.");
   }catch{say("Não foi possível salvar. Confira o espaço disponível.");}
 }
 async function add(input:HTMLInputElement,title?:string,part?:Part){
   const selected=Array.from(input.files??[]);input.value="";
   if(!selected.length)return;
   const valid=selected.filter(f=>allowed(f,MAX_AUDIO_MB));
   if(!valid.length)return say("Escolha arquivos de áudio válidos.");
   lock(true);
   try{
     const before=new Set((await inbox(user)).map(x=>x.id));
     const rows=await inbox(user,{add:valid});
     const incoming=rows.filter(e=>!before.has(e.id)&&valid.some(f=>f.name===e.file.name && f.size===e.file.size));
     const n=await archiveTracks(user,incoming,title&&part?{title,part}:undefined);
     say(n+" versões locais adicionadas. "+(incoming.length-n)+" sem sigla ou repetidas ficaram na caixa. "+(selected.length-valid.length)+" inválidas.");
   }catch{say("Confira o espaço livre do aparelho e a caixa de entrada.");}
   finally{changed?.();lock(false);}
 }
 return <div className="space-y-3">
   <label className="block cursor-pointer rounded-xl bg-primary/15 p-3 text-center font-semibold">Adicionar versões do aparelho
    <input type="file" accept="audio/*" multiple disabled={saving} className="sr-only" onChange={e=>void add(e.currentTarget)}/>
   </label>
   <p>{list.length} fichas · {files.length} arquivos locais · {(files.reduce((n,f)=>n+f.file.size,0)/1048576).toFixed(1)} MB</p>
   <p role="status">{status}</p>
   <select aria-label="Conferir reunião" className={field} value={filter} onChange={e=>choose(e.target.value)}>
    <option value="">Todas as reuniões</option>
    {LIBRARY_MEETINGS.map(m=><option key={m.id} value={m.id}>{m.day} · {m.name}</option>)}
   </select>
   {filter && <details><summary className="cursor-pointer py-2">Conferir áudios locais da reunião</summary>
     {options(filter).map(c=>{
       const group=list.filter(g=>g.meeting===filter&&g.category===c.id);
       const n=group.filter(g=>g.files.length).length;
       return <p key={c.id}>{c.label} · {n} com áudio local · {group.length-n} só no catálogo</p>;
     })}
   </details>}
   <ul className="max-h-[65dvh] overflow-y-auto">
   {shown.slice(0,limit).map(g=><li key={g.id} className="space-y-2 border-t py-3 [overflow-wrap:anywhere]">
    <h4 className="font-bold">{g.title}</h4>
    <p>{g.items.find(x=>x.artist && normalize(x.artist)!=="fundos")?.artist} {known.has(g.id)?"· Título na biblioteca":""}</p>
    {!!g.files.length && <PartButtons files={g.files} lyrics={g.lyrics}/>}
    {g.items.map(item=><div className="flex items-center justify-between gap-2" key={item.link}>
      <a className="py-2 text-primary underline" target="_blank" rel="noopener noreferrer" href={item.link}>{item.part?parts[item.part]:"Publicação"} · Telegram</a>
      <button type="button" className="min-h-11 px-2" disabled={busy} onClick={()=>{
        const value=prompt("Título e sigla da versão, por exemplo Paz (PR)",item.title+(item.part?" ("+item.part+")":""));
        if(value?.trim()){const info=identify(value.slice(0,180));rename(item.link,info.title,info.part);}
      }}>Corrigir</button>
      <button type="button" className="min-h-11 px-2" disabled={busy} onClick={()=>{if(confirm("Remover apenas este link?"))remove(item.link);}}>Remover</button>
    </div>)}
    <div className="grid grid-cols-2 gap-2">
     <select className={field} aria-label="Reunião da ficha" value={g.meeting} onChange={e=>patch(g,{meeting:e.target.value,category:""})}>
      <option value="">Reunião</option>{LIBRARY_MEETINGS.map(m=><option key={m.id} value={m.id}>{m.id==="fju"?"FJU":m.id==="especiais"?"Especiais":m.day}</option>)}
     </select>
     <select className={field} aria-label="Etapa da ficha" value={g.category} disabled={!g.meeting} onChange={e=>patch(g,{category:e.target.value})}>
      <option value="">Etapa</option>{options(g.meeting).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
     </select>
    </div>
    <details><summary className="cursor-pointer py-2">Versões · {g.lyrics?"Ver letra":"Adicionar letra"}</summary>
      <p>Vincule uma versão por vez, mesmo com nome em código.</p>
      {Object.entries(parts).map(([code,label])=>{
        const audio=g.files.find(f=>f.part===code);
        return <div className="border-b py-2" key={code}>{audio?<button type="button" className="min-h-11" onClick={async()=>{
          if(!confirm("Excluir a cópia local de "+audio.file.name+"?"))return;
          try{await inbox(user,{localParts:true,remove:audio.id});window.dispatchEvent(new Event("bluana-parts"));}catch{say("Erro ao remover a versão.");}
        }}>{label} · Remover cópia local</button>:<label className="block cursor-pointer p-2">+ {label}
          <input type="file" className="sr-only" accept="audio/*" disabled={saving} onChange={e=>void add(e.currentTarget,g.title,code as Part)}/>
        </label>}</div>;
      })}
      {g.lyrics.split(/(\[refrão\])/gi).map((text,i)=><span key={i} className={i%2?"block font-bold text-primary":"whitespace-pre-wrap"}>{text}</span>)}
      <form key={g.lyrics} onSubmit={e=>{e.preventDefault();patch(g,{lyrics:String(new FormData(e.currentTarget).get("lyrics")??"")});}}>
       <textarea className={field} aria-label="Letra digitada" name="lyrics" rows={5} defaultValue={g.lyrics}/>
       <button className="min-h-11 font-semibold">Salvar letra</button>
      </form>
    </details>
   </li>)}
   </ul>
   {shown.length>limit&&<button type="button" className={field} onClick={()=>more(limit+20)}>Ver mais fichas</button>}
 </div>;
}
