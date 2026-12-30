import {createContext} from "react";
import type {cards} from "@/lib/song-cards";
import {normalize,parts,identify} from "@/lib/song-parts";
import {LIBRARY_MEETINGS} from "@/lib/meetings";
import {options} from "@/lib/audio-batch";
import {PartButtons} from "./part-buttons";

type Group=ReturnType<typeof cards>[number];
export type Feed={user:string;groups:Group[]};
export const LibraryFeed=createContext<((feed:Feed)=>void)|null>(null);
export function matchGroups(groups:Group[],songs:{id:string;title:string}[],term:string,meeting?:string,category?:string){
 const ids=new Map<string,string>();
 for(const song of songs){
   const id=identify(song.title).id;
   if(!ids.has(id))ids.set(id,song.id);
 }
 const attached=new Map<string,Group>();
 const extra:Group[]=[];
 const query=normalize(term);
 for(const g of groups){
   if(!g.items.length || (meeting&&meeting!==g.meeting) || (category&&category!==g.category))continue;
   const id=ids.get(g.id);
   if(id)attached.set(id,g);
   else if(!query||g.id.includes(query)||g.items.some(i=>normalize(i.artist||"").includes(query)))extra.push(g);
 }
 return {attached,extra};
}
export function TelegramRow({group:g,attached=false,register}:{group:Group;attached?:boolean;register?:()=>void}){
 const day=LIBRARY_MEETINGS.find(m=>m.id===g.meeting);
 const label=options(g.meeting).find(c=>c.id===g.category)?.label;
 return <details className="rounded-xl bg-primary/5 px-3 text-sm [overflow-wrap:anywhere]">
   <summary className="cursor-pointer py-3">
    {!attached&&<strong>{g.title} · </strong>}
    <span className="text-primary">Telegram · {g.items.length} {g.items.length===1?"link":"links"}</span>
    <span className="block text-xs text-muted-foreground">{[g.items.find(i=>i.artist)?.artist,day?.day,label,g.files.length?"Áudio local":attached?"":"Somente links"].filter(Boolean).join(" · ")}</span>
   </summary>
   {register&&<button type="button" className="mb-2 w-full min-h-11 rounded-xl bg-primary px-3 font-semibold text-primary-foreground" onClick={register}>Cadastrar para o roteiro</button>}
   {g.files.length>0&&<PartButtons files={g.files} lyrics={g.lyrics}/>}
   {g.items.map((i,n)=><a key={i.link} className="block min-h-11 py-3 text-primary underline" href={i.link} target="_blank" rel="noopener noreferrer">{i.part?parts[i.part]:"Publicação "+(n+1)} · Abrir no Telegram</a>)}
   {g.lyrics&&<details><summary className="cursor-pointer py-3">Ver letra</summary><p className="whitespace-pre-wrap pb-3">{g.lyrics}</p></details>}
 </details>;
}
