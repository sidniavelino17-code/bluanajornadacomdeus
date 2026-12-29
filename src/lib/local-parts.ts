import {readTitle} from "./audio-smart";
import {inbox, type Entry} from "./audio-inbox";
import {identify,parts,type Part} from "./song-parts";
import type {LocalTrack} from "./song-cards";
export async function localTracks(user:string){
 const rows=await inbox(user,{localParts:true});
 return rows.filter(r=>"part" in r && Object.hasOwn(parts,String(r.part)) && "title" in r) as (Entry&LocalTrack)[];
}
export async function archiveTracks(user:string,rows:Entry[],override?:{title:string;part:Part}){
 const current=await localTracks(user);
 const seen=new Set(current.map(t=>JSON.stringify([identify(t.title).id,t.part])));
 const archive=[];
 for(const row of rows){
   const named=identify(row.file.name);
   const info=override??(named.part?named:identify(await readTitle(row.file)));
   if(!info.part)continue;
   const key=JSON.stringify([identify(info.title).id,info.part]);
   if(seen.has(key))continue;
   archive.push({id:row.id,title:info.title,part:info.part});
   seen.add(key);
 }
 if(archive.length)await inbox(user,{archive});
 window.dispatchEvent(new Event("bluana-parts"));
 return archive.length;
}
