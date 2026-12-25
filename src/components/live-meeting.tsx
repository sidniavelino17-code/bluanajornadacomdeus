import { isCorinho, parseLyrics, activeLyric } from "@/lib/corinho";
import { useEffect, useMemo, useRef, useState } from "react";
import { SkipBack, SkipForward, Play, Pause, Timer, Volume2, NotebookPen, AudioLines, VolumeX, Copy, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PrayerShortcuts } from "@/components/prayer-shortcuts";
import { Button } from "@/components/ui/button";
import { usePlayer, useProgress } from "@/lib/player";
import type { Song } from "@/lib/library";
import { meetingStageLabel, type Meeting } from "@/lib/meetings";

type HistoryEntry = {id: number; name: string; date: string; summary: string; durationSeconds?: number; tracks?: string[]; references?: string[]; notes?: string};
function readHistory(key: string): HistoryEntry[] {
  try { const data: unknown = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(data) ? data.filter((v): v is HistoryEntry => !!v && typeof v.id === "number" && typeof v.name === "string" && typeof v.date === "string" && typeof v.summary === "string").slice(0,100) : []; } catch { return []; }
}
export function LiveMeeting({ meeting, songs, close, userEmail }: { meeting: Meeting; songs: Song[]; close: () => void; userEmail: string }) {
  const p = usePlayer();
  const progress = useProgress();
  const [manual, setManual] = useState(false);
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [focus, setFocus] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const historyKey = "bluana:command-history:v1:" + userEmail;
  const [history,setHistory] = useState<HistoryEntry[]>(()=>readHistory(historyKey));
  const [historyOpen,setHistoryOpen] = useState(false);
  const [analyticsOpen,setAnalyticsOpen] = useState(false);
  const [calendarOpen,setCalendarOpen] = useState(false);
  const [month,setMonth] = useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const monthDays = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const dayCounts = useMemo(()=>{const counts=new Map<string,number>();for(const v of history){const key=localDay(new Date(v.date));counts.set(key,(counts.get(key)??0)+1);}return counts;},[history]);
  const backupInput = useRef<HTMLInputElement>(null);
  function exportHistory() { const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,entries:readHistory(historyKey)},null,2)],{type:"application/json"})); const link=document.createElement("a");link.href=url;link.download="bluana-history-backup.json";link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000); }
  async function restoreHistory(file: File) { try { if(!userEmail || file.size>5*1024*1024) throw new Error(); const data=JSON.parse(await file.text()); if(data?.version!==1 || !Array.isArray(data.entries) || data.entries.length>100) throw new Error(); const entries: HistoryEntry[]=data.entries.map((v: HistoryEntry)=>{if(!v || !Number.isSafeInteger(v.id) || typeof v.name!=="string" || typeof v.date!=="string" || !Number.isFinite(Date.parse(v.date)) || typeof v.summary!=="string") throw new Error();return {id:v.id,name:v.name,date:v.date,summary:v.summary,durationSeconds:typeof v.durationSeconds==="number"&&Number.isFinite(v.durationSeconds)&&v.durationSeconds>=0?v.durationSeconds:undefined,tracks:Array.isArray(v.tracks)?v.tracks.filter(t=>typeof t==="string"):undefined,references:Array.isArray(v.references)?v.references.filter(t=>typeof t==="string").slice(0,50):undefined,notes:typeof v.notes==="string"?v.notes:undefined};}); const merged=new Map(readHistory(historyKey).map(v=>[v.id,v])); for(const v of entries) if(!merged.has(v.id)) merged.set(v.id,v); if(merged.size>100){setHistoryStatus("O backup ultrapassa o limite de 100 relatórios. Libere espaço antes de importar.");return;} if(window.confirm(`Importar ${merged.size-readHistory(historyKey).length} novos relatórios? Os registros existentes serão preservados.`))persistHistory([...merged.values()].sort((a,b)=>b.id-a.id)); } catch {setHistoryStatus("Backup inválido ou incompatível. Nenhum relatório foi alterado.");} }
  const [search,setSearch] = useState("");
  const [dateFrom,setDateFrom] = useState("");
  const [dateTo,setDateTo] = useState("");
  const filteredHistory = useMemo(()=>history.filter(v=>{const d=new Date(v.date);const day=Number.isFinite(d.getTime())?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`:"";return (v.name+" "+d.toLocaleDateString("pt-BR")).toLocaleLowerCase().includes(search.toLocaleLowerCase()) && (!dateFrom || day>=dateFrom) && (!dateTo || day<=dateTo);}),[history,search,dateFrom,dateTo]);
  const {measured,totalSeconds,topTracks} = useMemo(()=>{
  const measured = filteredHistory.filter(v=>typeof v.durationSeconds==="number" && Number.isFinite(v.durationSeconds) && v.durationSeconds>=0);
  const totalSeconds = measured.reduce((sum,v)=>sum+(v.durationSeconds ?? 0),0);
  const trackCounts = new Map<string,number>();
  for(const v of filteredHistory) if(Array.isArray(v.tracks)) for(const title of v.tracks) if(typeof title==="string") trackCounts.set(title,(trackCounts.get(title)??0)+1);
  const topTracks = [...trackCounts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,10);
  return {measured,totalSeconds,topTracks};},[filteredHistory]);
  const [selected,setSelected] = useState<number|null>(null);
  const [historyStatus,setHistoryStatus] = useState("");
  function persistHistory(next: HistoryEntry[]) { try { localStorage.setItem(historyKey,JSON.stringify(next)); setHistory(next); setHistoryStatus("Histórico atualizado neste navegador."); } catch { setHistoryStatus("Não foi possível salvar. Exporte o relatório para guardar uma cópia."); } }
  const [customize, setCustomize] = useState(false);
  const [referencesOpen, setReferencesOpen] = useState(false);
  const [referenceInput, setReferenceInput] = useState("");
  const [references, setReferences] = useState<string[]>([]);
  const [showPreparation, setShowPreparation] = useState(true);
  const [showProgress, setShowProgress] = useState(true);
  const [summaryStatus, setSummaryStatus] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [checked, setChecked] = useState<boolean[]>([false,false,false,false,false]);
  const checklist = ["Conferir sequência do roteiro","Verificar fundos rápidos","Conferir volume do aparelho","Preparar referências bíblicas","Conferir avisos e anotações"];
  const [start] = useState(Date.now);
  const [seconds, setSeconds] = useState(0);
  const row = useRef<HTMLButtonElement>(null);
  const same = p.meetingId === meeting.id && p.queue.length === songs.length &&
    songs.every((song, i) => p.queue[i]?.id === song.id);
  const index = same ? p.index : -1;
  const current = songs[index];
  const next = songs[index + 1];
  const corinho = isCorinho(meeting.id, current?.category) && !p.prayerBackground;
  const lyricKey = "bluana:corinho-lyrics:v1:" + userEmail + ":" + current?.id + ":" + p.variant;
  const [lyric,setLyric] = useState("");
  const [editingLyric,setEditingLyric] = useState(false);
  const [lyricStatus,setLyricStatus] = useState("");
  const [largeLyric,setLargeLyric] = useState(false);
  useEffect(()=>{try{setLyric(localStorage.getItem(lyricKey) || "");}catch{setLyric("");}setEditingLyric(false);setLyricStatus("");setLargeLyric(false);},[lyricKey]);
  const timedLines = useMemo(()=>parseLyrics(lyric),[lyric]);
  const activeLine = activeLyric(timedLines, progress.currentTime);

  const [played, setPlayed] = useState<number[]>([]);
  useEffect(() => {
    if (same && index >= 0 && index < songs.length && p.isPlaying && !p.prayerBackground) setPlayed(old => old.includes(index) ? old : [...old, index]);
  }, [same, index, songs.length, p.isPlaying, p.prayerBackground]);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    let alive = true;
    let lock: WakeLockSentinel | undefined;
    async function acquire() {
      if (document.hidden || !navigator.wakeLock || (lock && !lock.released)) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (!alive) void lock.release();
      } catch { /* optional on mobile */ }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [start]);
  useEffect(() => {
    p.setManualMeeting(manual && same ? meeting.id : null);
    return () => p.setManualMeeting(null);
  }, [manual, meeting.id, same, p.setManualMeeting]);
  useEffect(() => { row.current?.scrollIntoView({ block: "nearest" }); }, [index]);
  function play(i: number) {
    if (songs[i]) p.playQueue(songs, i, meeting.id);
  }
  const summary = [meeting.name, new Date(start).toLocaleString("pt-BR"), `Duração da sessão: ${Math.floor(seconds/60)} min ${seconds%60} s`, `Faixas iniciadas: ${played.length}/${songs.length}`, ...played.map(i=>songs[i]?.title).filter(Boolean), "", "Referências bíblicas:", ...references, "", "Anotações:", notes || "Sem anotações"].join("\n");
  function exportSummary(format: "txt" | "json" = "txt") {
    const report = {version:1, meetingId:meeting.id, meetingName:meeting.name, startedAt:new Date(start).toISOString(), durationSeconds:seconds, totalTracks:songs.length, startedTracks:played.map(i=>({id:songs[i]?.id,title:songs[i]?.title})), references, notes, preparation:checklist.map((label,i)=>({label,checked:checked[i]}))};
    const content = format === "json" ? JSON.stringify(report,null,2) : summary;
    const url = URL.createObjectURL(new Blob([content], {type:format === "json" ? "application/json" : "text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href=url; link.download=`bluana-reuniao-${start}.${format}`; link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent className="flex h-[96dvh] w-[96vw] max-w-xl flex-col gap-2 overflow-y-auto rounded-2xl p-3">
      <DialogTitle className="pr-9 text-base flex items-center gap-2"><AudioLines className="size-5 text-primary"/> BluAna Command</DialogTitle>
      <div className="rounded-xl border border-primary/30 bg-card p-3"><p className="text-xs text-muted-foreground">REUNIÃO AO VIVO</p><div className="flex items-center justify-between gap-2"><h2 className="min-w-0 [overflow-wrap:anywhere] font-bold">{meeting.name}</h2><span className="flex shrink-0 items-center gap-1 tabular-nums text-sm"><Timer className="size-4"/>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2,"0")}</span></div>{showProgress && <><progress className="mt-2 h-2 w-full accent-blue-500" aria-label="Faixas iniciadas" max={Math.max(1,songs.length)} value={played.length}/><p className="text-xs text-muted-foreground">{played.length} de {songs.length} faixas iniciadas</p></>}</div>
      <DialogDescription className="sr-only">Modo reunião. Fechar mantém o áudio.</DialogDescription>
      <Button variant="outline" aria-expanded={customize} onClick={()=>setCustomize(v=>!v)}>Personalizar painel</Button>
      {customize && <section className="space-y-2 rounded-xl border bg-card p-3" aria-label="Personalizar painel"><p className="text-xs text-muted-foreground">Preferências desta sessão. Os controles essenciais permanecem disponíveis.</p>{[{label:"Indicador de progresso",value:showProgress,set:setShowProgress},{label:"Preparação",value:showPreparation,set:setShowPreparation},{label:"Anotações abertas",value:showNotes,set:setShowNotes},{label:"Mesa de áudio aberta",value:showAudio,set:setShowAudio}].map(item=><label key={item.label} className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-blue-500" checked={item.value} onChange={e=>item.set(e.target.checked)}/>{item.label}</label>)}<Button variant="outline" size="sm" onClick={()=>{setShowProgress(true);setShowPreparation(true);setShowNotes(false);setShowAudio(false);}}>Restaurar painel</Button></section>}
      {showPreparation && <Button variant="outline" aria-expanded={preparing} onClick={()=>setPreparing(v=>!v)}>{preparing?"Fechar preparação":"Preparar reunião"} · {checked.filter(Boolean).length}/{checklist.length}</Button>}
      {showPreparation && preparing && <section aria-label="Conferência da reunião" className="space-y-2 rounded-xl border border-primary/30 bg-card p-3"><h2 className="font-bold">Lista de preparação</h2><p className="text-xs text-muted-foreground">Conferência manual desta sessão. Não altera o roteiro nem o áudio.</p>{checklist.map((item,i)=><label key={item} className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-blue-500" checked={checked[i]} onChange={e=>{const value=e.target.checked;setChecked(old=>old.map((v,j)=>j===i?value:v));}}/>{item}</label>)}<Button variant="outline" size="sm" onClick={()=>setChecked(checklist.map(()=>false))}>Limpar conferência</Button></section>}
      <div className="rounded-2xl bg-gradient-to-br from-blue-950 to-slate-950 p-3 text-white">
        <p className="whitespace-normal [overflow-wrap:anywhere] font-bold text-cyan-200">{p.prayerBackground?.title || (current ? `${meetingStageLabel(meeting,current.category)} · ${current.title}` : "Roteiro pronto")}</p>
        <p className="whitespace-normal [overflow-wrap:anywhere] text-xs">{p.prayerBackground && current ? "Retomar · " + current.title :
          !manual && same && p.shuffle ? "Aleatório ativo" : !manual && same && p.repeat === "one" ? "Repetir faixa" :
          "A seguir · " + ((next ? `${meetingStageLabel(meeting,next.category)} · ${next.title}` : undefined) ?? (!manual && p.repeat === "all" ? songs[0]?.title : "Fim do roteiro"))}</p>
      </div>
      {corinho && <section className="space-y-2 rounded-xl border border-primary/40 bg-card p-3">
        <h2 className="font-bold text-primary">Modo Corinho Inteligente</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.corinhoRepeat} onChange={e=>p.setCorinhoRepeat(e.target.checked)}/> Repetir corinho continuamente</label>
        <input aria-label="Posição do corinho" type="range" className="w-full" min={0} max={progress.duration || 1} step={0.1} value={Math.min(progress.currentTime,progress.duration || 1)} disabled={p.loading || !progress.duration} onChange={e=>p.seek(Number(e.target.value))}/>
        <div className={largeLyric?"text-center text-2xl whitespace-pre-wrap":"text-center text-base whitespace-pre-wrap"}>{timedLines.length?(timedLines[activeLine]?.text || "Aguardando primeiro verso"):(lyric || "Letra ainda não cadastrada")}</div>
        <div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={()=>setLargeLyric(v=>!v)}>{largeLyric?"Reduzir letra":"Ampliar letra"}</Button><Button variant="outline" onClick={()=>setEditingLyric(v=>!v)}>Editar letra</Button></div>
        {editingLyric && <><p className="text-xs text-muted-foreground">Cole letra própria, autorizada ou de domínio público. Para sincronizar, use [00:12.50] antes de cada verso. Salvo neste navegador por música e versão.</p><textarea aria-label="Letra do corinho" className="w-full rounded-lg border bg-background p-2" rows={5} maxLength={20000} value={lyric} onChange={e=>{setLyric(e.target.value);setLyricStatus("");}}/><Button onClick={()=>{try{localStorage.setItem(lyricKey,lyric);setLyricStatus("Letra salva neste navegador.");setEditingLyric(false);}catch{setLyricStatus("Não foi possível salvar a letra.");}}}>Salvar letra</Button></>}
        {lyricStatus && <p role="status" className="text-xs">{lyricStatus}</p>}
        <Button className="w-full" disabled={p.loading || p.fading || !p.isPlaying} onClick={()=>{p.setCorinhoRepeat(false);p.fadeOutForPrayer();}}>Finalizar suavemente</Button>
        <p className="text-xs text-muted-foreground">Após finalizar, use Próxima para iniciar a etapa seguinte.</p>
      </section>}
      <div className="flex items-center justify-between gap-2 text-sm">
        <span>{songs.length} faixas</span>
        <Button variant="outline" size="sm" aria-pressed={manual} onClick={() => setManual(!manual)}>
          {manual ? "Manual · pausa ao fim" : "Automático"}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2"><Button variant="outline" aria-pressed={showNotes} onClick={()=>setShowNotes(v=>!v)}><NotebookPen className="size-4"/> Anotações</Button><Button variant="outline" aria-pressed={focus} onClick={()=>setFocus(v=>!v)}>{focus?"Mostrar roteiro":"Concentração"}</Button></div>
      {showNotes && <label className="text-sm">Anotações temporárias<textarea className="mt-1 w-full rounded-lg border bg-background p-2" rows={3} value={notes} onChange={e=>{setNotes(e.target.value);setCopied(false);setCopyError(false);}} placeholder="Notas desta sessão (não são salvas)"/><Button type="button" variant="outline" size="sm" disabled={!notes.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(notes);setCopied(true);setCopyError(false);}catch{setCopyError(true);}}}><Copy className="size-4"/>{copied?"Copiado":"Copiar notas"}</Button>{copyError && <span role="status" className="block text-xs">Não foi possível copiar automaticamente. Selecione o texto para copiar.</span>}</label>}
      <div hidden={focus} className="min-h-32 flex-1 space-y-1 overflow-y-auto overscroll-contain">
        {songs.map((song,i) => <button key={i} ref={index === i ? row : undefined}
          aria-current={index === i ? "true" : undefined} onClick={() => i === index ? p.toggle() : play(i)}
          className={"flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left " + (index === i ? "bg-primary text-primary-foreground" : i === index + 1 ? "border border-primary/60 bg-primary/10" : "bg-card")}>
          <span>{played.includes(i) && i !== index ? "✓" : i+1}</span><span className="min-w-0"><span className="block whitespace-normal [overflow-wrap:anywhere] text-xs opacity-80">{meetingStageLabel(meeting,song.category)}</span>
          <span className="block whitespace-normal [overflow-wrap:anywhere] font-semibold">{song.title}</span></span>
        </button>)}
      </div>
      <div className="[&_section]:mt-0 [&_section]:p-2 [&_h2]:text-sm [&_section>div:nth-child(2)]:mt-1 [&_section>div:nth-child(2)>button]:min-h-12 [&_section>div:nth-child(2)>button]:gap-1 [&_section>div:nth-child(2)>button]:py-2 [&_section>div:nth-child(2)_svg]:hidden [&_section>p]:hidden [&_section>button]:mt-1 [&_section>button]:min-h-9">
        <PrayerShortcuts meetingId={meeting.id} live />
      </div>
      <div className="grid grid-cols-2 gap-2"><Button variant="outline" aria-pressed={showAudio} onClick={()=>setShowAudio(v=>!v)}><Volume2 className="size-4"/> Mesa de áudio</Button><Button variant="outline" disabled={!p.isPlaying && !p.loading && !p.fading} onClick={()=>p.pause()}><ShieldCheck className="size-4"/> Pausa imediata</Button></div>
      {showAudio && <div className="grid grid-cols-2 gap-2 rounded-xl border p-2"><Button variant="outline" aria-pressed={p.muted} onClick={()=>p.toggleMute()}><VolumeX className="size-4"/>{p.muted?"Restaurar som":"Silenciar"}</Button><Button variant="outline" disabled={!p.isPlaying && !p.fading} onClick={()=>p.fading?p.cancelFade():p.fadeOutForPrayer()}>{p.fading?"Cancelar redução":"Reduzir e pausar"}</Button>{[0.25,0.5,0.75,1].map(v=><Button key={v} variant="outline" size="sm" disabled={p.fading || p.loading} onClick={()=>p.setVolume(v,true)}>{Math.round(v*100)}%</Button>)}</div>}
      <label className="flex items-center gap-3 text-sm"><Volume2 className="size-4"/>{p.prayerBackground ? "Fundo" : "Volume"}
        <input className="h-9 min-w-0 flex-1 accent-blue-500" type="range" value={p.muted ? 0 : p.volume} disabled={p.fading || p.loading}
          min="0" max="1" step="0.01" onChange={e => p.setVolume(Number(e.target.value), true)}/>
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] gap-2 pb-[env(safe-area-inset-bottom)]">
        <Button className="h-14" variant="outline" aria-label="Anterior" disabled={index <= 0} onClick={() => play(index-1)}><SkipBack /></Button>
        <Button className="h-14" disabled={!current && !p.prayerBackground && !songs.length} onClick={() => current || p.prayerBackground ? p.toggle() : play(0)}>
          {(current || p.prayerBackground) && p.isPlaying ? <><Pause />Pausar</> : <><Play />{current ? "Retomar" : "Tocar"}</>}
        </Button>
        <Button className="h-14" variant="outline" aria-label="Próxima" disabled={!current || !next} onClick={() => play(index+1)}><SkipForward /></Button>
      </div>
      <Button variant="outline" aria-expanded={referencesOpen} onClick={()=>setReferencesOpen(v=>!v)}>Referências bíblicas · {references.length}</Button>
      {referencesOpen && <section className="space-y-2 rounded-xl border bg-card p-3"><h2 className="font-bold">Referências da reunião</h2><p className="text-xs text-muted-foreground">Organize as passagens para consulta. As referências são incluídas no resumo exportado.</p><label className="block text-sm">Nova referência<input className="mt-1 w-full rounded-lg border bg-background p-2" value={referenceInput} maxLength={160} placeholder="Ex.: João 14:26" onChange={e=>setReferenceInput(e.target.value)}/></label><Button disabled={!referenceInput.trim() || references.length>=50 || references.includes(referenceInput.trim())} onClick={()=>{setReferences(old=>[...old,referenceInput.trim()]);setReferenceInput("");}}>Adicionar referência</Button>{references.map((ref,i)=><div key={ref} className="flex items-center justify-between gap-2 rounded-lg border p-2"><span className="min-w-0 break-words text-sm">{ref}</span><Button variant="ghost" size="sm" aria-label={`Remover ${ref}`} onClick={()=>setReferences(old=>old.filter((_,j)=>j!==i))}>Remover</Button></div>)}</section>}
      <Button variant="outline" aria-expanded={historyOpen} onClick={()=>{setHistoryOpen(v=>!v);setHistory(readHistory(historyKey));}}>BluAna History</Button>
      {historyOpen && <section className="space-y-2 rounded-xl border bg-card p-3"><h2 className="font-bold">Histórico local</h2><p className="text-xs text-muted-foreground">Até 100 relatórios neste navegador, separados por conta. Não sincroniza entre aparelhos.</p><Button disabled={!userEmail || (history.length>=100 && !history.some(v=>v.id===start))} onClick={()=>persistHistory([{id:start,name:meeting.name,date:new Date(start).toISOString(),summary,durationSeconds:seconds,references:[...references],notes,tracks:played.map(i=>songs[i]?.title).filter((title): title is string=>typeof title==="string")},...history.filter(v=>v.id!==start)])}>Salvar resumo desta sessão</Button><p role="status" className="text-xs">{historyStatus}</p><input aria-label="Pesquisar histórico" className="w-full rounded-lg border bg-background p-2" placeholder="Pesquisar reunião ou data" value={search} onChange={e=>setSearch(e.target.value)}/><div className="grid grid-cols-2 gap-2"><label className="min-w-0 text-xs">De<input type="date" className="block w-full min-w-0 rounded-lg border bg-background p-1" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></label><label className="min-w-0 text-xs">Até<input type="date" className="block w-full min-w-0 rounded-lg border bg-background p-1" value={dateTo} onChange={e=>setDateTo(e.target.value)}/></label></div><div className="grid grid-cols-2 gap-2 text-sm"><div className="rounded-lg border p-2">Salvos: <strong>{history.length}</strong></div><div className="rounded-lg border p-2">Encontrados: <strong>{filteredHistory.length}</strong></div></div><Button variant="outline" size="sm" onClick={()=>{setSearch("");setDateFrom("");setDateTo("");}}>Limpar filtros</Button><div className="grid grid-cols-2 gap-2"><Button variant="outline" disabled={!userEmail || !history.length} onClick={exportHistory}>Exportar backup</Button><Button variant="outline" disabled={!userEmail} onClick={()=>backupInput.current?.click()}>Restaurar backup</Button><input ref={backupInput} type="file" accept=".json,application/json" hidden onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void restoreHistory(file);}}/></div><p className="text-xs text-muted-foreground">O backup contém anotações e referências. Guarde o arquivo em local privado.</p><Button variant="outline" aria-expanded={calendarOpen} onClick={()=>setCalendarOpen(v=>!v)}>Calendário de reuniões</Button>{calendarOpen && <section className="space-y-2 rounded-xl border p-2"><div className="flex items-center justify-between gap-1"><Button variant="ghost" size="sm" aria-label="Mês anterior" onClick={()=>setMonth(d=>new Date(d.getFullYear(),d.getMonth()-1,1))}>‹</Button><strong className="text-sm capitalize">{month.toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</strong><Button variant="ghost" size="sm" aria-label="Próximo mês" onClick={()=>setMonth(d=>new Date(d.getFullYear(),d.getMonth()+1,1))}>›</Button></div><div className="grid grid-cols-7 gap-1 text-center">{["D","S","T","Q","Q","S","S"].map((d,i)=><span key={i} className="text-xs text-muted-foreground">{d}</span>)}{Array.from({length:month.getDay()},(_,i)=><span key={`empty-${i}`}/>)}{Array.from({length:monthDays},(_,i)=>{const day=i+1,key=localDay(new Date(month.getFullYear(),month.getMonth(),day)),count=dayCounts.get(key)??0;return <button key={key} type="button" aria-label={`${day}, ${count} relatórios`} aria-pressed={dateFrom===key&&dateTo===key} className={`min-h-10 rounded-md border text-xs ${count?"border-primary bg-primary/15 font-bold":""} ${dateFrom===key&&dateTo===key?"ring-2 ring-primary":""}`} onClick={()=>{setSearch("");setDateFrom(key);setDateTo(key);}}>{day}{count>0&&<span className="block text-[10px]">{count}</span>}</button>;})}</div><p className="text-xs text-muted-foreground">Dias destacados têm relatórios salvos. Toque em um dia para filtrar a lista.</p></section>}<Button variant="outline" aria-expanded={analyticsOpen} onClick={()=>setAnalyticsOpen(v=>!v)}>Estatísticas do período</Button>{analyticsOpen && <section className="space-y-2 rounded-xl border p-3"><h3 className="font-bold">BluAna Analytics</h3><p className="text-xs text-muted-foreground">Somente relatórios filtrados. Registros antigos podem não ter dados estruturados.</p><div className="grid grid-cols-2 gap-2 text-sm"><div>Tempo registrado: <strong>{Math.floor(totalSeconds/60)} min</strong></div><div>Média por sessão: <strong>{measured.length?Math.round(totalSeconds/measured.length/60)+" min":"—"}</strong></div></div><p className="text-xs">{measured.length}/{filteredHistory.length} relatórios com duração registrada.</p><h4 className="font-semibold text-sm">Faixas mais iniciadas</h4>{topTracks.length===0 && <p className="text-xs">Sem dados musicais estruturados.</p>}{topTracks.map(([title,count])=><div key={title} className="space-y-1"><div className="flex justify-between gap-2 text-xs"><span className="break-words">{title}</span><strong>{count}</strong></div><progress className="h-2 w-full accent-blue-500" aria-label={title} value={count} max={topTracks[0][1]}/></div>)}</section>}{filteredHistory.length===0 && <p className="text-sm text-muted-foreground">Nenhum relatório encontrado.</p>}{filteredHistory.map(v=><div key={v.id} className="space-y-2 rounded-lg border p-2"><Button variant="ghost" className="w-full justify-start whitespace-normal" onClick={()=>setSelected(old=>old===v.id?null:v.id)}>{v.name} · {new Date(v.date).toLocaleDateString("pt-BR")}</Button>{selected===v.id && <><pre className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">{v.summary}</pre><Button variant="outline" disabled={!Array.isArray(v.references)&&typeof v.notes!=="string"} onClick={()=>{if(window.confirm("Acrescentar referências e anotações deste relatório à sessão atual? O roteiro musical não será alterado.")){setReferences(old=>[...new Set([...old,...(Array.isArray(v.references)?v.references.filter(t=>typeof t==="string"):[])])].slice(0,50));if(typeof v.notes==="string"&&v.notes.trim())setNotes(old=>[old,v.notes].filter(Boolean).join("\n\n"));setHistoryStatus("Planejamento reaproveitado na sessão atual.");}}}>Reaproveitar planejamento</Button><Button variant="outline" onClick={()=>{if(window.confirm("Excluir este relatório local?"))persistHistory(history.filter(x=>x.id!==v.id));}}>Excluir relatório</Button></>}</div>)}</section>}
      <Button variant="outline" aria-expanded={summaryOpen} onClick={()=>{setSummaryOpen(v=>!v);setSummaryStatus("");}}>Resumo da reunião</Button>
      {summaryOpen && <section className="space-y-2 rounded-xl border border-primary/30 bg-card p-3"><h2 className="font-bold">Resumo da sessão</h2><p className="text-xs text-muted-foreground">Copie ou exporte antes de fechar. Esta ação não encerra a reprodução.</p><pre className="whitespace-pre-wrap break-words text-sm">{summary}</pre><div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(summary);setSummaryStatus("Resumo copiado.");}catch{setSummaryStatus("Não foi possível copiar. Use exportar.");}}}>Copiar resumo</Button><Button onClick={()=>exportSummary("txt")}>Exportar TXT</Button><Button variant="outline" onClick={()=>exportSummary("json")}>Exportar dados (JSON)</Button></div><p role="status" className="text-xs">{summaryStatus}</p></section>}
    </DialogContent>
  </Dialog>;
}
