import { useMemo, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { smart, coded, cue, readTitle, type Preference } from "@/lib/audio-smart";
import { audioTitle, inbox, type Entry } from "@/lib/audio-inbox";
import { destination, options, plan, runQueue, type Destination, type Draft } from "@/lib/audio-batch";
import { currentUserId, saveBatchGroup, songsQuery, type Variant } from "@/lib/library";
import { PURPOSES, LIBRARY_MEETINGS as MEETINGS } from "@/lib/meetings";
import { usePlayer } from "@/lib/player";
import { Button } from "@/components/ui/button";

type Props = {
  selection?: ReadonlySet<string>; user:string; entries:Entry[]; titles:string[]; initial:Destination;
  setEntries:(items:Entry[])=>void; sending:boolean; setSending:(on:boolean)=>void; busy:boolean;
};
const field = "block w-full min-w-0 min-h-11 rounded-xl border bg-card px-2 text-sm";

export function AudioBatch({selection,user,entries,titles,initial,setEntries,sending,setSending,busy}:Props) {
  const client = useQueryClient();
  const player = usePlayer();
  const storage = "bluana:lote:destino:" + user;
  const [remembered] = useState(()=>{
    try { return destination(localStorage.getItem(storage)); }
    catch { return destination(null); }
  });
  const [common,setCommon] = useState(initial);
  const [edits,edit] = useState<Record<string,Partial<Draft>>>({});
  const [status,report] = useState("");
  const [progress,setProgress] = useState({done:0,total:0});
  const stop = useRef(false);
  const active = useRef(false);
  const mounted = useRef(true);
  const playing = player.isPlaying || !!player.prayerBackground;
  useEffect(()=>{
    mounted.current = true;
    return ()=>{mounted.current=false; stop.current=true;};
  },[]);
  useEffect(()=>{
    if (playing) stop.current=true;
  },[playing]);
  const historyKey=storage+":preferencias";
  const [history]=useState<Preference[]>(()=>{
    try {
      const list=JSON.parse(localStorage.getItem(historyKey) || "[]");
      return Array.isArray(list)?list.slice(0,12):[];
    } catch {return [];}
  });
  const [names,setNames]=useState<Record<string,string>>({});
  const [reading,setReading]=useState(true);
  const [preview,listen]=useState<Entry>();
  const [src,setSrc]=useState("");
  useEffect(()=>{
    if(!preview) return;
    const url=URL.createObjectURL(preview.file);
    setSrc(url);
    return ()=>URL.revokeObjectURL(url);
  },[preview]);
  useEffect(()=>{if(playing || sending) listen(undefined);},[playing,sending]);
  useEffect(()=>{
    let cancelled=false;
    async function scan(){
      const found:Record<string,string>={};
      setReading(true);
      for(const {id,file} of entries){
        if(cancelled) return;
        if(coded(audioTitle(file.name))) found[id]=await readTitle(file);
      }
      if(!cancelled){setNames(found);setReading(false);}
    }
    void scan();
    return ()=>{cancelled=true;};
  },[entries]);
  const source=(entry:Entry)=>names[entry.id]?names[entry.id]+".mp3":entry.file.name;
  const suggested = useMemo(()=>entries.map(entry=>({
    ...smart(names[entry.id]?names[entry.id]+".mp3":entry.file.name,common,remembered,history), entry,
  })),[entries,names,common,remembered,history]);
  const tracks = suggested.map(t=>({...t, skip:selection ? !selection.has(t.entry.id) : t.skip, ...edits[t.entry.id]}));
  const {ready,blocked} = plan(tracks,titles);
  const selectedTracks=tracks.filter(t=>!t.skip);
  const unnamed=selectedTracks.filter(t=>!t.title.trim()).length;
  const duplicates=[...blocked.values()].filter(v=>/repetida|já cadastrado|Mesmo título/.test(v)).length;
  function patch(id:string, value:Partial<Draft>) {
    edit(prev=>({...prev,[id]:{...prev[id],...value}}));
  }
  function changeCommon(value: Destination) {
    setCommon(value);
    edit(prev=>Object.fromEntries(Object.entries(prev).map(([id,item])=>{
      const next={...item};
      delete next.meeting;
      delete next.category;
      delete next.review;
      return [id,next];
    })));
  }
  async function start() {
    if (reading || !ready.length || playing || active.current || busy) return;
    if (!window.confirm("Cadastrar "+ready.length+" música(s) com os destinos mostrados? As faixas com aviso ou desmarcadas ficarão na caixa.")) return;
    active.current=true;
    stop.current=false;
    setSending(true);
    setProgress({done:0,total:ready.length});
    report("Conferindo biblioteca…");
    let done=0;
    async function process() {
      if (await currentUserId()!==user) throw new Error("A conta mudou. Reabra a biblioteca.");
      const latest = await client.fetchQuery({...songsQuery,staleTime:0});
      const fresh = await inbox(user);
      const ids = new Set(fresh.map(e=>e.id));
      const selected = ready.flatMap(g=>g.tracks);
      if (selected.some(t=>!ids.has(t.entry.id)) || plan(selected,latest.map(s=>s.title)).blocked.size) {
        setEntries(fresh);
        throw new Error("A caixa ou a biblioteca mudou. Revise o lote novamente.");
      }
      let learned=history;
      await runQueue(ready,()=>stop.current || !mounted.current || !navigator.onLine,async group=>{
        report("Enviando "+(done+1)+" de "+ready.length+" · "+group.title);
        const song=await saveBatchGroup(user,group);
        for(const t of group.tracks){
          const changed=edits[t.entry.id];
          const tag=cue(source(t.entry)) || cue(t.title+".mp3");
          if(tag && changed && ("meeting" in changed || "category" in changed || "variant" in changed)){
            learned=[{cue:tag,meeting:t.meeting,category:t.category,variant:t.variant},...learned.filter(p=>p?.cue!==tag)].slice(0,12);
            try {localStorage.setItem(historyKey,JSON.stringify(learned));} catch { /* opcional */ }
          }
        }
        done++;
        if (mounted.current) {
          client.setQueryData(songsQuery.queryKey,old=>[song,...(old??[]).filter(s=>s.id!==song.id)]);
          setProgress({done,total:ready.length});
        }
        try { localStorage.setItem(storage,JSON.stringify({meeting:group.meeting,category:group.category})); } catch { /* optional */ }
        try {
          const left=await inbox(user,{remove:group.tracks.map(t=>t.entry.id)});
          if(mounted.current) setEntries(left);
        } catch {
          throw new Error("Música salva, mas a cópia local permaneceu na caixa. Confira antes de repetir.");
        }
      });
      report(done===ready.length ? "Concluído. Músicas cadastradas: "+done :
        "Pausado. Confira os itens restantes e toque em Organizar e importar para continuar.");
    }
    try {
      if (navigator.locks) {
        await navigator.locks.request(storage,{ifAvailable:true},async lock=>{
          if(!lock) throw new Error("Já existe um envio em outra aba.");
          await process();
        });
      } else await process();
    } catch (err) {
      report((err instanceof Error ? err.message : "Falha no envio.")+" As pendências continuam na caixa.");
    } finally {
      active.current=false;
      if(mounted.current) setSending(false);
      void client.invalidateQueries({queryKey:songsQuery.queryKey});
    }
  }
  return <div className="space-y-3">
    <div role="status" className="font-medium [overflow-wrap:anywhere]">{status}</div>
    {progress.total>0 && <div>{progress.done} de {progress.total} músicas
      <progress className="block w-full" value={progress.done} max={progress.total} aria-label="Músicas salvas"/>
    </div>}
    {!!entries.length && <>
      <fieldset className="min-w-0 space-y-3" disabled={sending || busy || reading}>
        <legend className="font-bold">Destino do lote</legend>
        <p><strong>{entries.length} na caixa · {selectedTracks.length} marcados</strong></p>
        <p role="status">{reading?"Lendo títulos…":(selectedTracks.length-unnamed)+" com título · "+unnamed+" para identificar · "+duplicates+" possíveis duplicatas"}</p>
        <Button type="button" variant="outline" onClick={()=>edit(prev=>Object.fromEntries(entries.map(e=>[e.id,{...prev[e.id],skip:false}])))}>Incluir todos os pendentes</Button>
        <p>O modo automático usa o nome, correções anteriores por finalidade e o último destino deste aparelho. Alterar o lote redefine os destinos individuais.</p>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          <select className={field} aria-label="Reunião do lote" value={common.meeting} onChange={e=>changeCommon({meeting:e.target.value,category:""})}>
            <option value="">Reunião automática</option>
            {MEETINGS.map(m=><option key={m.id} value={m.id}>{m.day} · {m.name}</option>)}
          </select>
          <select className={field} aria-label="Categoria do lote" disabled={!common.meeting} value={common.category} onChange={e=>changeCommon({...common,category:e.target.value})}>
            <option value="">Categoria automática</option>
            {options(common.meeting).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <p>Voz, fundo e refrão com o mesmo título e destino serão reunidos em uma música. Confira as sugestões.</p>
        <details className="text-sm text-muted-foreground">
          <summary className="cursor-pointer py-2">Como o nome do arquivo é lido?</summary>
          <p>O arquivo [4ª feira] Busca - Paz (PB).mp3 sugere quarta-feira, Busca e Fundo. PB indica playback. Marcações como FJU, DOM, Voz e Refrão também são reconhecidas. Você pode corrigir cada campo antes do envio.</p>
        </details>
        <ul className="max-h-[52dvh] space-y-3 overflow-y-auto">
          {tracks.map(({entry,title,meeting,category,variant,skip,review})=><li key={entry.id} className="space-y-2 rounded-xl border p-3">
            <label className="flex min-h-10 items-center gap-2 [overflow-wrap:anywhere]">
              <input className="size-5 shrink-0" type="checkbox" checked={!skip} onChange={()=>patch(entry.id,{skip:!skip})}/>{entry.file.name}
            </label>
            {!skip && <div className="space-y-1">
              {names[entry.id] && <p>Título recuperado do áudio</p>}
              <Button type="button" variant="outline" disabled={playing} onClick={()=>listen(preview?.id===entry.id?undefined:entry)}>
                {preview?.id===entry.id?"Fechar prévia":"Ouvir prévia"}
              </Button>
              {preview?.id===entry.id && src && !playing && <audio key={src} controls className="w-full" src={src}/>}
            </div>}
            {!skip && <div className="grid min-w-0 gap-2 sm:grid-cols-2">
              <input placeholder="Digite o nome da música" aria-label="Título da música" value={title} className={field} onChange={e=>patch(entry.id,{title:e.target.value})}
                onBlur={e=>{
                  if(!e.target.value.trim() || !coded(audioTitle(entry.file.name))) return;
                  const hint=smart(e.target.value+".mp3",{meeting,category},remembered,history);
                  patch(entry.id,{meeting:meeting || hint.meeting,category:category || hint.category});
                }}/>
              <select className={field} aria-label="Versão" value={variant} onChange={e=>patch(entry.id,{variant:e.target.value as Variant})}>
                <option value="voz">Voz</option><option value="fundo">Fundo / playback</option><option value="refrao">Refrão</option>
              </select>
              <select className={field} aria-label="Reunião da faixa" value={meeting} onChange={e=>patch(entry.id,{meeting:e.target.value,category:PURPOSES.some(c=>c.id===category)?category:smart(source(entry),{meeting:e.target.value,category:""},remembered,history).category})}>
                <option value="">Escolher reunião</option>
                {MEETINGS.map(m=><option key={m.id} value={m.id}>{m.day} · {m.name}</option>)}
              </select>
              <select className={field} aria-label="Categoria da faixa" value={category} onChange={e=>patch(entry.id,{category:e.target.value})}>
                <option value="">Sem categoria</option>
                {(meeting?options(meeting):PURPOSES).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>}
            {!skip && review && <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0" checked={false}
                onChange={()=>patch(entry.id,{review:""})}/>Conferi a versão e o destino
            </label>}
            {blocked.has(entry.id) && <p className="text-amber-300">{blocked.get(entry.id)}</p>}
          </li>)}
        </ul>
      </fieldset>
      <p>{ready.length} música(s) prontas · {blocked.size} arquivo(s) para revisar</p>
      {playing && <p>Há áudio em reprodução. O lote aguarda o fim da reprodução após concluir a música em envio.</p>}
      {sending ? <Button onClick={()=>{stop.current=true;report("Pausando após a música atual…");}}>Pausar após esta música</Button> :
        <Button disabled={reading || playing || busy || !ready.length} onClick={()=>void start()}>Organizar e importar ({ready.length})</Button>}
    </>}
  </div>;
}
