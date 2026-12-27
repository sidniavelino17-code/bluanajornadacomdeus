import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {songsQuery,getSignedUrl} from "@/lib/library";
import {usePlayer} from "@/lib/player";
import {clip,moods,cues} from "@/lib/dynamic-audio";
import {Play,Pause,SkipBack,SkipForward,ChevronDown,ChevronUp,Heart} from "lucide-react";

const slots=[...moods,...cues];
type Sounds=Record<number,File>;
function localSounds(user:string,change?:{slot:number;file?:File}){
  return new Promise<Sounds>((resolve,reject)=>{
    const open=indexedDB.open("bluana:sons:"+user,1);
    open.onupgradeneeded=()=>open.result.createObjectStore("sounds");
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      try{
        const tx=db.transaction("sounds",change?"readwrite":"readonly");
        const store=tx.objectStore("sounds");
        const files:Sounds={};
        tx.oncomplete=()=>resolve(files);
        tx.onabort=()=>reject(tx.error);
        if(change){
          if(change.file)store.put(change.file,change.slot);
          else store.delete(change.slot);
        }
        const cursor=store.openCursor();
        cursor.onsuccess=()=>{
          const row=cursor.result;
          if(row){files[Number(row.key)]=row.value;row.continue()}
        };
      }catch(error){reject(error)}finally{db.close()}
    };
  });
}

function checkSound(file:File){
  return new Promise<void>((resolve,reject)=>{
    const audio=new Audio();
    const url=URL.createObjectURL(file);
    const timeout=window.setTimeout(()=>finish(false),15000);
    function finish(ok:boolean){
      clearTimeout(timeout);
      audio.onloadeddata=audio.onerror=null;
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(url);
      if(ok)resolve();else reject(new Error("audio"));
    }
    audio.preload="auto";
    audio.onloadeddata=()=>finish(true);
    audio.onerror=()=>finish(false);
    audio.src=url;
  });
}

type Track={id:string; title:string; path?:string; url?:string};
export function DynamicPlayer({user,planned,song,pin}:{user:string;planned?:number;song?:{id:string;title:string};pin?:(song:{id:string;title:string})=>void}){
  const main=usePlayer();
  const [open,expand]=useState(false);
  const songs=useQuery({...songsQuery,enabled:open||!!(song&&!moods.some((_,i)=>String(i)===song.id))});
  const [files,add]=useState<Track[]>([]);
  const tracks:Track[]=[...moods.map((title,i)=>({title,id:String(i)})),...files];
  for(const s of songs.data??[]){
    const path=s.backing_path||s.audio_path;
    if(path)tracks.push({id:s.id,title:s.title,path});
  }
  const key="bluana:fundos-dinamicas:"+user;
  const [stars,star]=useState<string[]>(()=>{
    try{const x=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(x)?x:[]}catch{return []}
  });
  const [track,select]=useState<Track>(tracks[0]);
  const [playing,mark]=useState(false);
  const [quiet,speak]=useState(false);
  const [volume,level]=useState(45);
  const [repeat,loop]=useState(true);
  const [random,mix]=useState(false);
  const [auto,enable]=useState(false);
  const [warning,warn]=useState("");
  const bg=useRef<HTMLAudioElement>(null);
  const fx=useRef<HTMLAudioElement>(null);
  const clock=useRef<HTMLAudioElement>(null);
  const urls=useRef(new Map<string,string>());
  const request=useRef(0);
  const fade=useRef(0);
  const stopping=useRef(false);
  const loaded=useRef("");
  const target=volume/100*(quiet?.2:1);
  const [editing,edit]=useState(false);
  const [slot,pick]=useState(moods.length);
  const [busy,wait]=useState(true);
  const [status,report]=useState("");
  const [custom,display]=useState<Sounds>({});
  const overrides=useRef<Sounds>({});
  const session=useRef(0);
  useEffect(()=>{
    const current=++session.current;
    wait(true);
    localSounds(user).then(files=>{
      if(current!==session.current)return;
      overrides.current=files;
      display(files);
      loaded.current="";
    }).catch(()=>{
      if(current===session.current)warn("Não foi possível abrir os sons salvos neste navegador.");
    }).finally(()=>{if(current===session.current)wait(false)});
    return ()=>{session.current++};
  },[user]);
  async function replaceSound(file?:File){
    const current=session.current;
    wait(true);report("Salvando…");
    try{
      if(file)await checkSound(file);
      if(current!==session.current)return;
      const files=await localSounds(user,{slot,file});
      if(current!==session.current)return;
      const key=String(slot);
      const old=urls.current.get(key);
      if(loaded.current===key){pause();loaded.current=""}
      if(old){
        if(fx.current?.src===old)fx.current.pause();
        urls.current.delete(key);
        URL.revokeObjectURL(old);
      }
      overrides.current=files;
      display(files);
      report(file?"Som salvo neste aparelho.":"Som original restaurado.");
    }catch(error){
      if(current===session.current)report(error instanceof Error&&error.message==="audio"
        ?"Não foi possível abrir o áudio. Tente um MP3 ou WAV."
        :"Não foi possível salvar. Confira o espaço e as permissões do navegador.");
    }finally{if(current===session.current)wait(false)}
  }
  function source(id:number){
    const k=String(id);
    if(!urls.current.has(k))urls.current.set(k,URL.createObjectURL(overrides.current[id]??clip(id)));
    return urls.current.get(k)!;
  }
  function adjust(to:number,stop=false){
    if(stopping.current&&!stop)return;
    stopping.current=stop;
    clearInterval(fade.current);
    const a=bg.current!;
    const from=a.volume;
    let i=0;
    fade.current=window.setInterval(()=>{
      i++;
      a.volume=Math.min(1,Math.max(0,from+(to-from)*i/16));
      if(i>=16){
        clearInterval(fade.current);
        if(stop){a.pause();if(a.src)a.currentTime=0;stopping.current=false;mark(false)}
      }
    },stop?70:18);
  }
  useEffect(()=>{
    const cache=urls.current;
    const nodes=[bg.current,fx.current,clock.current];
    return ()=>{
      request.current++;
      clearInterval(fade.current);
      nodes.forEach(a=>a?.pause());
      cache.forEach(url=>URL.revokeObjectURL(url));
      cache.clear();
    };
  },[]);
  function pause(){
    request.current++;
    clearInterval(fade.current);
    stopping.current=false;
    bg.current?.pause();
    mark(false);
  }
  async function play(t:Track,restart=false){
    pause();
    const token=request.current;
    const a=bg.current!;
    select(t);warn("");mark(true);
    try{
      if(restart||loaded.current!==t.id||a.error){
        const url=t.path?await getSignedUrl(t.path):t.url||source(+t.id);
        if(token!==request.current)return;
        a.src=url;loaded.current=t.id;
      }
      main.pause();
      a.volume=clock.current?.paused?target:target*.15;
      await a.play();
    }catch{
      if(token===request.current){mark(false);warn("Não foi possível tocar. Tente outra faixa.")}
    }
  }
  function next(step:number){
    const i=tracks.findIndex(t=>t.id===track.id);
    const jump=random&&step>0?1+Math.floor(Math.random()*(tracks.length-1)):step;
    void play(tracks[(i+jump+tracks.length)%tracks.length],true);
  }
  function effect(i:number){
    const a=fx.current!;
    a.src=source(i+6);a.volume=volume/100;
    void a.play().catch(e=>{if(e.name!=="AbortError")warn("Efeito indisponível.")});
  }
  const [suspense,setSuspense]=useState(false);
  useEffect(()=>{
    function update(e:Event){
      const seconds=(e as CustomEvent<number>).detail;
      setSuspense(seconds>0&&seconds<=10);
      if(seconds===0&&auto)effect(5);
    }
    window.addEventListener("bluana-countdown",update);
    return ()=>window.removeEventListener("bluana-countdown",update);
  },[auto,volume]);
  useEffect(()=>{
    const a=clock.current!;
    if(auto&&suspense){
      a.src=source(1);
      void a.play().catch(e=>{if(e.name!=="AbortError"){setSuspense(false);warn("Toque em um fundo para ativar o áudio.")}});
    }
    return ()=>a.pause();
  },[auto,suspense,custom[1]]);
  useEffect(()=>{
    clock.current!.volume=target;
    adjust(auto&&suspense?target*.15:target);
  },[target,auto,suspense]);
  const saved=stars.includes(track.id);
  const linked=song?tracks.find(t=>t.id===song.id):undefined;
  const cell="rounded-lg bg-white/15 px-2 py-2 active:bg-white/30 aria-pressed:bg-blue-600";
  return <section aria-label="Música de fundo" className="mb-3 rounded-2xl bg-gradient-to-br from-blue-950 to-blue-800 p-2 text-xs text-white">
    {song&&<button type="button" disabled={!linked} className="mb-2 min-h-11 w-full rounded-xl bg-white/15 p-2 font-bold disabled:opacity-60" onClick={()=>linked&&void play(linked,true)}>{linked?"Tocar música do roteiro":songs.isLoading?"Carregando música":"Música indisponível"} · {song.title}</button>}
    {!song&&planned!==undefined && planned>=0 && planned<moods.length && <button type="button" className="mb-2 min-h-11 w-full rounded-xl bg-white/15 p-2 font-bold" onClick={()=>void play(tracks[planned],true)}>Tocar fundo do roteiro · {moods[planned]}</button>}
    <audio ref={bg} loop={repeat} onEnded={()=>next(1)}/>
    <audio ref={fx}/><audio ref={clock} loop/>
    <div className="flex items-center gap-1">
      <button className="flex min-w-0 flex-1 items-center gap-1 text-left" aria-expanded={open} onClick={()=>expand(!open)}>
        {open?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
        <span className="truncate">Música de fundo<br/><b>{auto&&suspense?"Suspense · 10 s":track.title}</b></span>
      </button>
      <button className={cell} aria-label="Anterior" onClick={()=>next(-1)}><SkipBack size={16}/></button>
      <button className="rounded-full bg-white p-2.5 text-blue-900" aria-label={playing?"Pausar fundo":"Tocar fundo"} onClick={()=>playing?pause():void play(track)}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
      <button className={cell} aria-label="Próxima" onClick={()=>next(1)}><SkipForward size={16}/></button>
      <button className={cell} aria-pressed={quiet} onClick={()=>speak(!quiet)}>{quiet?"Voltar":"Falar"}</button>
    </div>
    {warning&&<p role="alert">{warning}</p>}
    {open&&<div className="mt-2 space-y-2">
      {pin&&<button type="button" className="min-h-11 w-full rounded-xl bg-blue-700 p-2" disabled={!!track.url} onClick={()=>pin({id:track.id,title:track.title})}>{track.url?"Para salvar, use uma faixa da biblioteca":"Vincular à etapa atual · "+track.title}</button>}
      <div className="flex items-center gap-2">
        <select aria-label="Escolher música" className="min-w-0 flex-1 rounded-lg bg-blue-950 p-2" value={track.id} onChange={e=>void play(tracks.find(t=>t.id===e.target.value)!,true)}>
          {[...tracks].sort((a,b)=>Number(stars.includes(b.id))-Number(stars.includes(a.id))).map(t=><option key={t.id} value={t.id}>{stars.includes(t.id)?"♥ ":""}{t.title}</option>)}
        </select>
        {!track.url&&<button className={cell} aria-label="Favorito" aria-pressed={saved} onClick={()=>{
          const list=saved?stars.filter(id=>id!==track.id):[...stars,track.id];
          star(list);try{localStorage.setItem(key,JSON.stringify(list))}catch{warn("Favorito válido só nesta sessão.")}
        }}><Heart size={16} fill={saved?"currentColor":"none"}/></button>}
        <label className={cell}>+ Celular<input type="file" accept="audio/*" className="sr-only" onChange={e=>{
          const file=e.target.files?.[0];if(!file)return;
          const url=URL.createObjectURL(file);
          urls.current.set(url,url);
          const t={id:url,title:file.name,url};
          add(old=>[...old,t]);void play(t);e.target.value="";
        }}/></label>
      </div>
      <p>+ Celular adiciona uma faixa só para esta sessão.</p>
      <button type="button" className={cell+" w-full font-semibold"} aria-expanded={editing} onClick={()=>edit(!editing)}>
        {editing?"Fechar edição":"Editar sons"}
      </button>
      {editing&&<div className="space-y-2 rounded-xl bg-blue-950/70 p-3">
        <label className="block">Escolha o som que deseja trocar
          <select className="mt-1 block w-full rounded-lg bg-blue-900 p-2 text-sm" disabled={busy} value={slot} onChange={e=>{pick(+e.target.value);report("")}}>
            {["Fundos","Efeitos rápidos"].map((group,g)=><optgroup key={group} label={group}>
              {slots.map((name,i)=>(i<moods.length)===(g===0)&&<option key={i} value={i}>{name}{custom[i]?" • Meu som":""}</option>)}
            </optgroup>)}
          </select>
        </label>
        <p className="break-all">{custom[slot]?.name||"Som original"}</p>
        <label className={cell+" relative block text-center text-sm font-semibold focus-within:ring-2"}>
          Escolher áudio do celular
          <input className="absolute inset-0 h-full w-full opacity-0" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" disabled={busy}
            onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void replaceSound(file)}}/>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} className={cell} onClick={()=>slot<moods.length?void play(tracks[slot],true):effect(slot-moods.length)}>Ouvir</button>
          <button type="button" className={cell} onClick={()=>{pause();fx.current?.pause()}}>Parar</button>
          {custom[slot]&&<button type="button" disabled={busy} className={cell} onClick={()=>void replaceSound()}>Restaurar original</button>}
        </div>
        <p role="status">{status}</p>
        <p>Os sons ficam salvos neste navegador. Limpar os dados do site apaga as trocas.</p>
      </div>}
      <div className="flex items-center gap-2">Volume <input className="min-w-0 flex-1" aria-label="Volume" type="range" value={volume} onChange={e=>level(+e.target.value)}/>{volume}%</div>
      <div className="grid grid-cols-3 gap-1">
        <button className={cell} aria-pressed={random} onClick={()=>{mix(!random);if(!random)loop(false)}}>Aleatório</button>
        <button className={cell} aria-pressed={repeat} onClick={()=>{loop(!repeat);if(!repeat)mix(false)}}>Repetir</button>
        <button className={cell} onClick={()=>{request.current++;enable(false);adjust(0,true);mark(false)}}>Parar suave</button>
        {moods.map((m,i)=><button key={m} className={cell} aria-pressed={track.id===String(i)} onClick={()=>void play(tracks[i],true)}>{m}</button>)}
      </div>
      <label className="flex items-center gap-2 py-1"><input type="checkbox" checked={auto} onChange={()=>enable(!auto)}/>Suspense nos últimos 10 s e sino no fim</label>
      <b>Efeitos rápidos</b>
      <div className="flex flex-wrap gap-1">{cues.map((c,i)=><button key={c} className={cell} onClick={()=>effect(i)}>{c}</button>)}</div>
    </div>}
  </section>
}

