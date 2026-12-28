import { readable, savedSignatures, signature } from "@/lib/audio-check";
import { useMemo, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { inbox, type Entry } from "@/lib/audio-inbox";
import { destination, options, plan, runQueue, smartDraft, learn, recall, type Destination, type Draft } from "@/lib/audio-batch";
import { currentUserId, saveBatchGroup, songsQuery, type Variant } from "@/lib/library";
import { MEETINGS } from "@/lib/meetings";
import { usePlayer } from "@/lib/player";
import { Button } from "@/components/ui/button";

type Props = {
  user:string; entries:Entry[]; titles:string[]; initial:Destination;
  setEntries:(items:Entry[])=>void; sending:boolean; setSending:(on:boolean)=>void; busy:boolean;
};
const field = "block w-full min-w-0 min-h-11 rounded-xl border bg-card px-2 text-sm";

export function AudioBatch({user,entries,titles,initial,setEntries,sending,setSending,busy}:Props) {
  const client = useQueryClient();
  const player = usePlayer();
  const storage = "bluana:lote:destino:" + user;
  const [remembered,remember] = useState(()=>{
    try { return destination(localStorage.getItem(storage)); }
    catch { return destination(null); }
  });
  const [history,setHistory]=useState(()=>{
    try {return recall(localStorage.getItem(storage+":historico"));} catch {return {};}
  });
  const [simple,setSimple]=useState(false);
  const [issues,setIssues]=useState<Record<string,string>>({});
  function forget() {
    setHistory({});
    remember(destination(null));
    try {localStorage.removeItem(storage); localStorage.removeItem(storage+":historico");}
    catch {report("Não foi possível apagar as preferências do navegador.");}
  }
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
  const suggested = useMemo(()=>entries.map(entry=>({
    ...smartDraft(entry.file.name,common,remembered,history), entry,
  })),[entries,common,remembered,history]);
  const tracks = suggested.map(t=>({...t, ...edits[t.entry.id]}));
  const {ready,blocked} = plan(tracks,titles);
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
    if (!ready.length || playing || active.current || busy) return;
    if (!window.confirm("Cadastrar "+ready.length+" música(s) com os destinos mostrados? As faixas com aviso ou desmarcadas ficarão na caixa.")) return;
    active.current=true;
    stop.current=false;
    setSending(true);
    setProgress({done:0,total:ready.length});
    report("Conferindo biblioteca…");
    let done=0;
    setIssues({});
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
      const hashes=new Map<string,string>();
      const seen=savedSignatures(latest);
      const issues:Record<string,string>={};
      const paused=()=>stop.current || !mounted.current || !navigator.onLine;
      let i=0;
      for(const {entry} of selected) {
        if(paused()) throw new Error("Verificação pausada.");
        report("Conferindo áudio "+(++i)+" de "+selected.length+" · "+entry.file.name);
        if(!await readable(entry.file)) {
          issues[entry.id]="O navegador não conseguiu ler o início do áudio. Confira o arquivo ou o formato.";
          continue;
        }
        const hash=await signature(entry.file,paused);
        if(seen.has(hash)) issues[entry.id]="Conteúdo idêntico a outro arquivo do lote ou da biblioteca. Desmarque a cópia.";
        seen.add(hash);
        hashes.set(entry.id,hash);
      }
      setIssues(issues);
      if(Object.keys(issues).length) {
        report("Revise os avisos abaixo e desmarque os arquivos indicados. Nenhuma música deste lote foi enviada.");
        return;
      }
      let memory=history;
      await runQueue(ready,paused,async group=>{
        report("Enviando "+(done+1)+" de "+ready.length+" · "+group.title);
        const song=await saveBatchGroup(user,group,{hashes,simple,paused,progress:(file,bytes)=>{
          if(mounted.current) report("Enviando "+file.name+" · "+Math.floor(100*bytes/file.size)+"%");
        }});
        done++;
        if (mounted.current) {
          client.setQueryData(songsQuery.queryKey,old=>[song,...(old??[]).filter(s=>s.id!==song.id)]);
          setProgress({done,total:ready.length});
        }
        memory=learn(memory,group);
        try {
          localStorage.setItem(storage,JSON.stringify({meeting:group.meeting,category:group.category}));
          localStorage.setItem(storage+":historico",JSON.stringify(memory));
        } catch { /* optional */ }
        try {
          const left=await inbox(user,{remove:group.tracks.map(t=>t.entry.id)});
          if(mounted.current) setEntries(left);
        } catch {
          throw new Error("Música salva, mas a cópia local permaneceu na caixa. Confira antes de repetir.");
        }
      });
      report(done===ready.length ? "Concluído. Músicas cadastradas: "+done :
        "Pausado. Confira os itens restantes e toque em Verificar e enviar para continuar.");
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
      <fieldset className="min-w-0 space-y-3" disabled={sending || busy}>
        <legend className="font-bold">Destino do lote</legend>
        <p>Sem indicação no nome, o BluAna sugere o destino usado duas vezes seguidas para essa versão ou o último destino do lote anterior. Mudar o destino do lote redefine os destinos individuais.</p>
        <button type="button" className="min-h-11 text-primary underline" onClick={forget}>Esquecer destinos salvos</button>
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
        <details>
          <summary className="cursor-pointer py-2">Opções de envio</summary>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={simple} onChange={e=>setSimple(e.target.checked)} />
            Usar envio convencional, sem retomada por partes
          </label>
          <p className="text-muted-foreground">Se a retomada não funcionar, use esta opção. O arquivo pendente recomeçará do início.</p>
        </details>
        <ul className="max-h-[52dvh] space-y-3 overflow-y-auto">
          {tracks.map(({entry,title,meeting,category,variant,skip,review,learned})=><li key={entry.id} className="space-y-2 rounded-xl border p-3">
            <label className="flex min-h-10 items-center gap-2 [overflow-wrap:anywhere]">
              <input className="size-5 shrink-0" type="checkbox" checked={!skip} onChange={()=>patch(entry.id,{skip:!skip})}/>{entry.file.name}
            </label>
            {!skip && <div className="grid min-w-0 gap-2 sm:grid-cols-2">
              <input aria-label="Título da música" value={title} className={field} onChange={e=>patch(entry.id,{title:e.target.value})}/>
              <select className={field} aria-label="Versão" value={variant} onChange={e=>patch(entry.id,{variant:e.target.value as Variant})}>
                <option value="voz">Voz</option><option value="fundo">Fundo / playback</option><option value="refrao">Refrão</option>
              </select>
              <select className={field} aria-label="Reunião da faixa" value={meeting} onChange={e=>patch(entry.id,{meeting:e.target.value,category:""})}>
                <option value="">Escolher reunião</option>
                {MEETINGS.map(m=><option key={m.id} value={m.id}>{m.day} · {m.name}</option>)}
              </select>
              <select className={field} aria-label="Categoria da faixa" value={category} onChange={e=>patch(entry.id,{category:e.target.value})}>
                <option value="">Sem categoria</option>
                {options(meeting).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>}
            {!skip && learned && !edits[entry.id]?.meeting && <p className="text-xs text-muted-foreground">Destino sugerido pelo histórico desta versão</p>}
            {!skip && issues[entry.id] && <p role="alert" className="text-amber-300">{issues[entry.id]}</p>}
            {!skip && review && <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0" checked={false}
                onChange={()=>patch(entry.id,{review:""})}/>Conferi a versão e o destino
            </label>}
            {blocked.has(entry.id) && <p className="text-amber-300">{blocked.get(entry.id)}</p>}
          </li>)}
        </ul>
      </fieldset>
      <p>{ready.length} música(s) prontas · {blocked.size} arquivo(s) para revisar</p>
      {playing && <p>Há áudio em reprodução. Pause o player antes de continuar o lote.</p>}
      {sending ? <Button onClick={()=>{stop.current=true;report("Pausando após a parte atual…");}}>Pausar envio</Button> :
        <Button disabled={playing || busy || !ready.length} onClick={()=>void start()}>Verificar e enviar ({ready.length})</Button>}
    </>}
  </div>;
}
