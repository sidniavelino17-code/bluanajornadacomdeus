import {useEffect,useState} from "react";
import {usePlayer} from "@/lib/player";
import {storePreparedAudio} from "@/lib/offline";
import {localTracks} from "@/lib/local-parts";
import {identify,parts} from "@/lib/song-parts";
import type {LocalTrack} from "@/lib/song-cards";
import type {Song} from "@/lib/library";

export function PartButtons({files,lyrics}:{files:LocalTrack[];lyrics:string}){
 const player=usePlayer();
 return <div className="flex flex-wrap gap-2">
  {files.map(f=><button type="button" key={f.id} className="rounded-xl border border-primary/50 px-3 min-h-11 aria-pressed:bg-primary/30"
    aria-pressed={player.prayerBackground?.id==="local:"+f.id}
    onClick={()=>{
      const path="local:"+f.id;
      storePreparedAudio(path,f.file);
      player.playPrayerBackground({id:path,title:f.title+" · "+parts[f.part],backing_path:path,lyrics,
        audio_path:null,chorus_path:null,category:"fundos-oracao",artist:"Neste aparelho",meetings:[],notes:""} as Song);
    }}>▶ {parts[f.part]}</button>)}
  {files.some(f=>player.prayerBackground?.id==="local:"+f.id) && <>
    <button type="button" className="min-h-11 px-2" onClick={player.pause}>Parar versão</button>
    {player.current && <button type="button" className="min-h-11 px-2" onClick={player.toggle}>Retomar roteiro</button>}
  </>}
 </div>;
}
export function PlayerParts({user,title,lyrics}:{user:string;title:string;lyrics:string}){
 const [files,set]=useState<LocalTrack[]>([]);
 useEffect(()=>{
   let alive=true;
   localTracks(user).then(rows=>{if(alive)set(rows.filter(f=>identify(f.title).id===identify(title).id));}).catch(()=>{if(alive)set([]);});
   return ()=>{alive=false;};
 },[user,title]);
 return files.length?<PartButtons files={files.filter(f=>identify(f.title).id===identify(title).id)} lyrics={lyrics}/>:null;
}
