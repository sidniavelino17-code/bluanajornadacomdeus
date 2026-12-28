import { Component, type ReactNode, memo, useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LyricsView } from "@/components/lyrics-view";
import { usePlayer, useProgress } from "@/lib/player";
import type { Song, Variant } from "@/lib/library";
import { categoryLabel } from "@/lib/meetings";
import { indexCues, lyricPosition, lrcOffset, type LyricLine, importText, limit, localText, lyricKey, read, save, stamp, timeline, variants, versions } from "@/lib/lyric-sheet";

const button = "min-h-11 rounded-xl border border-blue-400/40 px-3 py-2 text-sm font-semibold hover:bg-blue-500/20 aria-pressed:bg-blue-700 aria-pressed:text-white disabled:opacity-50";
const input = "min-w-0 w-full rounded-xl border border-blue-400/40 bg-slate-950 p-3 text-white";
type Props = { song: Song; email: string; version: Variant };

const leadKey = "bluana:lyric-lead";

function preference(key: string, min: number, fallback: number) {
  const raw = read(key);
  const n = Number(raw);
  return raw?.trim() && Number.isFinite(n) ? Math.max(min, Math.min(10, n)) : fallback;
}

const LineText = memo(function LineText({ line, size, word }: {
  line: LyricLine;
  size: number;
  word: number;
}) {
  if (!line.text.trim()) return null;
  if (!line.words || word < 0) return <LyricsView text={line.text} fontSize={size}/>;
  return (
    <p className="whitespace-pre-wrap font-medium leading-relaxed" style={{ fontSize: size }}>
      {line.words.map((part, i) => (
        <span key={i} className={i === word ? "rounded bg-cyan-200 text-blue-950" : undefined}>
          {part.text}
        </span>
      ))}
    </p>
  );
});

const Verses = memo(function Verses({ lines, index, size, upcoming, seconds, word, instrumental }: {
  lines: LyricLine[];
  index: number;
  size: number;
  upcoming: number;
  seconds: number;
  word: number;
  instrumental: boolean;
}) {
  const activeTime = lines[index]?.time;
  return <>{lines.map((line, i) => {
    const current = i === index;
    const next = i === upcoming;
    const past = line.time !== null && activeTime != null && line.time < activeTime;
    const tone = current ? "bg-blue-900 text-white" :
      next ? "bg-slate-900 text-yellow-200 ring-1 ring-inset ring-yellow-400" :
      past ? "text-muted-foreground" : "";
    return (
      <div key={i} className={"min-h-[0.9em] rounded-xl px-3 " + tone}>
        {(current || next) && (
          <p className={"pt-2 text-xs font-bold uppercase tracking-wider " +
            (current ? "text-cyan-200" : "text-yellow-300")}>
            {next ? "Próximo verso · " + seconds + " s" : instrumental ? "Instrumental" : "Verso atual"}
          </p>
        )}
        <div aria-current={current ? "true" : undefined} className={current || next ? "pb-2" : undefined}>
          {!(current && instrumental) && <LineText line={line} size={size} word={current ? word : -1}/>}
        </div>
      </div>
    );
  })}</>;
});

// Keep the last song timestamp across opening/closing the dialog during a shortcut.
function useSongTime(key: string) {
  const {currentTime} = useProgress();
  const {prayerBackground, loading} = usePlayer();
  const frozen = useRef({key, time: currentTime});
  const suspended = !!prayerBackground || loading;
  useEffect(() => {
    if (!suspended) frozen.current = {key, time: currentTime};
  }, [key, currentTime, suspended]);
  return suspended && frozen.current.key === key ? frozen.current.time : currentTime;
}

function Sheet({song, email, version, live, inlineSize, time = 0}: Props & {
  live: boolean; inlineSize?: number; time?: number;
}) {
  const p = usePlayer();
  const key = lyricKey(song, version);
  const [text, setText] = useState(() => localText(song,version,email) ?? song.lyrics);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  const [speed, setSpeed] = useState(16);
  const [size, setSize] = useState(()=>Math.max(16,Math.min(60,Number(read("bluana:pulpit-size"))||30)));
  function resize(value:number) { setSize(value); save("bluana:pulpit-size",String(value)); }
  const [follow, setFollow] = useState(true);
  const [lead, setLead] = useState(() => preference(leadKey, 0, 3));
  const [offset, setOffset] = useState(() => preference(key + ":offset", -10, 0));
  const [settings, setSettings] = useState(false);
  function correct(n: number) {
    setOffset(n);
    if (!save(key + ":offset", String(n))) setStatus("Correção válida só nesta tela.");
  }

  const [scroll, setScroll] = useState(false);
  const mounted = useRef(true);
  useEffect(()=>{ mounted.current=true; return ()=>{mounted.current=false;}; },[]);
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const lines = useMemo(() => timeline(text), [text]);
  const cues = useMemo(() => indexCues(lines), [lines]);
  const timed = cues.verses.length > 0;
  const connected = live && p.current?.id === song.id && version === p.variant;
  const suspended = connected && (!!p.prayerBackground || p.loading);
  const tracking = connected && timed;
  const corrected = time + offset;
  const { index, upcoming, seconds, instrumental } = lyricPosition(
    cues, tracking ? corrected : -1, tracking ? lead : 0,
  );
  const words = lines[index]?.words;
  let word = -1;
  if (words) {
    for (let i = 0; i < words.length; i++) {
      if (words[i].time <= corrected) word = i;
    }
  }

  useEffect(() => {
    const box = area.current;
    if (!box || !follow || !tracking || editing) return;
    const active = box.children[index] as HTMLElement | undefined;
    const upcomingRow = box.children[upcoming] as HTMLElement | undefined;
    const anchor = active ?? upcomingRow;
    let top = anchor ? anchor.offsetTop - box.clientHeight / 3 : 0;
    if (anchor && upcomingRow) {
      const bottom = upcomingRow.offsetTop + upcomingRow.offsetHeight;
      top = Math.min(anchor.offsetTop, Math.max(top, bottom - box.clientHeight));
    }
    box.scrollTop = Math.max(0, top);
  }, [index, upcoming, size, inlineSize, follow, tracking, editing, settings, lines]);

  useEffect(() => {
    if (tracking) setScroll(false);
  }, [tracking]);
  useEffect(() => {
    const box = area.current;
    if (!box || !scroll || tracking || suspended || editing || (connected && !p.isPlaying)) return;
    let position = box.scrollTop;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      position += speed * Math.min(200,now-previous)/1000;
      previous = now;
      box.scrollTop = position;
      if (position >= box.scrollHeight-box.clientHeight) setScroll(false);
    }, 50);
    return () => window.clearInterval(timer);
  }, [scroll, speed, suspended, editing, tracking, connected, p.isPlaying]);

  function change(value: string) {
    if (value.length > limit) return setStatus("Limite de 20 mil caracteres.");
    setText(value);
    setStatus(save(key,value) ? "Salvo neste navegador." : "Falha ao salvar. Copie o texto antes de sair.");
  }

  function insert(marker?: string) {
    const field = editor.current;
    if (!field) return;
    const start = field.selectionStart===0 ? 0 : text.lastIndexOf("\n", field.selectionStart - 1)+1;
    const rest = text.slice(start);
    const prefix = marker ? "["+marker+"]\n" : stamp(Math.max(0, corrected + lrcOffset(text)));
    const updated = text.slice(0,start) + prefix + (marker ? rest : rest.replace(/^[ \t]*\[\d+:[0-5]\d(?:\.\d+)?\]/,""));
    change(updated);
    const next = updated.indexOf("\n",start);
    const cursor = next < 0 ? updated.length : next+1;
    requestAnimationFrame(() => {
      field.setSelectionRange(cursor,cursor);
      field.scrollTop = Math.max(0,(updated.slice(0,cursor).split("\n").length-3)*24);
    });
  }

  async function upload(file: File) {
    setBusy(true);
    try {
      const value = await importText(file);
      if (!mounted.current) return;
      if (!text.trim() || window.confirm("Substituir esta letra local pelo arquivo?")) change(value);
    } catch { setStatus("Escolha TXT ou LRC em UTF-8, com até 20 mil caracteres."); }
    finally { setBusy(false); }
  }

  function manual() { setScroll(false); setFollow(false); }

  return <>
    <div className="flex flex-wrap items-center gap-2">
      <button className={button} disabled={busy} onClick={()=>setEditing(!editing)}>{editing?"Ler letra":"Editar letra"}</button>
      {!editing && <>
        {inlineSize===undefined && <><button className={button} aria-label="Diminuir fonte" onClick={()=>resize(Math.max(16,size-2))}>A−</button>
        <button className={button} aria-label="Aumentar fonte" onClick={()=>resize(Math.min(60,size+2))}>A+</button></>}
        {timed && connected ?
          <button className={button} aria-pressed={follow} onClick={()=>setFollow(!follow)}>{follow ? "Seguir verso" : "Retomar acompanhamento"}</button> :
          <><button className={button} aria-pressed={scroll} onClick={()=>setScroll(!scroll)}>{scroll?"Parar rolagem":"Rolar"}</button>
          <input className="h-10 w-24 accent-sky-400" aria-label="Velocidade de rolagem" type="range" min={4} max={60} value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></>}
        <button className={button} onClick={()=>change(text)}>Salvar offline</button>
      </>}
    </div>
    {!editing && tracking && (
      <div className="shrink-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium tabular-nums">
            {suspended ? "Sincronização em pausa" :
              !p.isPlaying ? "Reprodução pausada" :
              seconds > 0 && lead > 0 ? "Próximo em " + seconds + " s" : "Letra sincronizada"}
          </span>
          <button className={button} onClick={() => setSettings(v => !v)} aria-expanded={settings}>
            Ajustar sincronização
          </button>
        </div>
        {settings && (
          <div className="space-y-2 rounded-xl border border-blue-400/40 p-3 text-sm">
            <label className="block">
              Antecipação · {lead === 0 ? "desligada" : lead + " s"}
              <input className="block h-9 w-full accent-sky-400" type="range" min={0} max={10}
                step={1} value={lead} disabled={suspended}
                onChange={e => {
                  setLead(Number(e.target.value));
                  if (!save(leadKey, e.target.value)) setStatus("Antecipação válida só nesta tela.");
                }}/>
            </label>
            <label className="block">
              Correção · {offset > 0 ? "+" : ""}{offset.toFixed(1).replace(".", ",")} s
              <input className="block h-9 w-full accent-sky-400" type="range" min={-10} max={10}
                step={0.5} value={offset} disabled={suspended}
                onChange={e => correct(Number(e.target.value))}/>
            </label>
            <p>Arraste à esquerda para atrasar a letra ou à direita para adiantá-la nesta versão.</p>
            <button className={button} disabled={suspended} onClick={() => correct(0)}>Zerar correção</button>
          </div>
        )}
      </div>
    )}
    {!editing && connected && !timed && text.trim() && (
      <p className="text-sm">Sem tempos. Use “Editar letra” para marcar os versos ou importar um LRC.</p>
    )}
    {suspended && <p className="text-sm">Letra do roteiro mantida durante o carregamento ou fundo rápido.</p>}
    {status && <p className="text-sm" role="status">{status}</p>}
    {editing ? <div className="min-h-28 flex-1 space-y-2 overflow-y-auto">
      <p className="text-sm">Edição automática neste aparelho para {versions[version]}. Use letras próprias ou autorizadas. Selecione a linha e marque o tempo para avançar.</p>
      <textarea className={input+" leading-6"} aria-label="Texto da letra" ref={editor} rows={7} maxLength={limit} value={text} disabled={busy} onChange={e=>change(e.target.value)}/>
      <div className="flex flex-wrap gap-2">
        {connected && <button className={button} disabled={suspended || busy} onClick={()=>insert()}>Marcar {stamp(time)}</button>}
        {["Estrofe","Refrão"].map(marker=><button key={marker} className={button} disabled={busy} onClick={()=>insert(marker)}>+ {marker}</button>)}
        <button className={button} disabled={busy} onClick={()=>{
          if (window.confirm("Voltar à letra do cadastro nesta versão?")) {
            if (save(key,null)) {
              setText(song.lyrics);
              setStatus("Letra do cadastro restaurada.");
              if (localText(song,version,email) !== null) change(song.lyrics);
            } else setStatus("Falha ao restaurar.");
          }
        }}>Restaurar cadastro</button>
      </div>
      <label className="block text-sm">Importar TXT ou LRC
        <input type="file" disabled={busy} accept=".txt,.lrc" className={input} onChange={e=>{
          const file = e.target.files?.[0];
          e.target.value="";
          if (file) void upload(file);
        }}/>
      </label>
    </div> :
    <div ref={area} onTouchMove={manual} onWheel={manual} tabIndex={0}
      role="region" aria-label="Letra completa"
      className={"relative min-h-24 min-w-0 space-y-1 overflow-y-auto text-center [overflow-wrap:anywhere] " +
        (inlineSize !== undefined ? "max-h-[60dvh]" : "flex-1 overscroll-contain")}>
      {text.trim() ? <Verses lines={lines} index={index} size={inlineSize ?? size} upcoming={upcoming} seconds={upcoming >= 0 ? seconds : 0} word={word} instrumental={instrumental}/> : <p>Use Editar letra para escrever ou importar.</p>}
    </div>}
  </>;
}

function Reader({song,email,version,live,close,time}:Props & {live:boolean;close:()=>void;time?:number}) {
  const p = usePlayer();
  const [chosen,setChosen] = useState(version);
  const active = live ? version : chosen;
  return <Dialog open onOpenChange={open=>{if(!open) close();}}>
    <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-2 overflow-y-auto bg-slate-950 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-white sm:rounded-none">
      <DialogTitle className="max-h-20 shrink-0 overflow-y-auto pr-10 [overflow-wrap:anywhere]">{song.title}</DialogTitle>
      <DialogDescription className="text-sky-200">{live?"Modo púlpito · "+versions[active]:"Leitura sem iniciar áudio"}</DialogDescription>
      {!live && <select aria-label="Versão da letra" className={input} value={chosen} onChange={e=>setChosen(e.target.value as Variant)}>
        {variants.map(v=><option key={v} value={v}>{versions[v]}</option>)}
      </select>}
      <Sheet key={lyricKey(song,active)} song={song} version={active} email={email} live={live} time={time}/>
      <div className="sticky bottom-0 flex shrink-0 flex-wrap justify-center gap-2 bg-slate-950">
        {live && active==="refrao" && song.chorus_path && !p.prayerBackground &&
          <button className={button} aria-pressed={p.chorusEndMode==="loop"} onClick={()=>p.setChorusEndMode(p.chorusEndMode==="loop"?"stop":"loop")}>Repetir refrão</button>}
        {(p.current || p.prayerBackground) && <button className={button+" bg-blue-700"} onClick={p.pause}>Pausa imediata</button>}
        <button className={button} onClick={close}>Fechar letra</button>
      </div>
    </DialogContent>
  </Dialog>;
}

function Preview({content, storageKey, time}: {content:string; storageKey:string; time:number}) {
  const {prayerBackground, loading} = usePlayer();
  const lines = useMemo(() => timeline(content), [content]);
  const cues = useMemo(() => indexCues(lines), [lines]);
  const [offset] = useState(() => preference(storageKey + ":offset", -10, 0));
  const [lead] = useState(() => preference(leadKey, 0, 3));
  const {index, upcoming, seconds, instrumental} = lyricPosition(cues, time + offset, lead);
  const current = instrumental ? "Instrumental" : lines[index]?.text ?? "Aguardando primeiro verso";
  return (
    <div className="max-h-32 overflow-auto whitespace-pre-wrap text-center [overflow-wrap:anywhere]">
      {(prayerBackground || loading) && <p className="text-xs">Sincronização em pausa</p>}
      {cues.verses.length ? (
        <>
          <p className="rounded-lg bg-blue-900 px-2 py-1 text-white">{current}</p>
          {upcoming >= 0 && (
            <p className="mt-1 rounded-lg bg-slate-900 px-2 py-1 text-yellow-200">
              Próximo em {seconds} s · {lines[upcoming].text}
            </p>
          )}
        </>
      ) : content}
    </div>
  );
}

function LivePanel({song,email,version,compact=false,fontSize=20}:Props & {compact?:boolean;fontSize?:number}) {
  const [open,setOpen] = useState(false);
  const key = lyricKey(song,version);
  const time = useSongTime(key);
  const content = useMemo(() => compact && !open ? (localText(song,version,email) ?? song.lyrics) : "",
    [compact, open, song, version, email]);
  return <>
    <button className={button+" w-full bg-blue-700 text-white"} onClick={()=>setOpen(true)}>Letras · Modo púlpito</button>
    {compact && content && <Preview key={key} content={content} storageKey={key} time={time}/>}
    {!compact && !open && (
      <div className="mt-3 grid min-w-0 grid-cols-1 gap-2 [overflow-wrap:anywhere]">
        <Sheet key={key} song={song} email={email} version={version} live inlineSize={fontSize} time={time}/>
      </div>
    )}
    {open && <Reader song={song} email={email} version={version} live time={time} close={()=>setOpen(false)}/>}
  </>;
}

function normalize(s:string) {
  return s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
}

function LibraryPanel({songs,email}:{songs:Song[];email:string}) {
  const [open,setOpen] = useState(false);
  const [selected,select] = useState<Song|null>(null);
  const [favorites,setFavorites] = useState(false);
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("");
  const [revision,refresh] = useState(0);
  const [error,setError] = useState(false);
  const entries = useMemo(()=>open ? songs.map(song=>{
    const copies = variants.map(v=>localText(song,v,email));
    return {song,star:!!read(lyricKey(song,"star")),offline:copies.some(t=>!!t?.trim()),
      search:normalize([song.title,song.artist,song.lyrics,...copies].join(" "))};
  }) : [],[open,songs,email,revision]);
  const term = normalize(query.trim());
  const results = entries.filter(item=>(!favorites||item.star) && (!category||category===item.song.category) && item.search.includes(term));
  return <div className="mt-4">
    <button className={button} aria-expanded={open} onClick={()=>setOpen(!open)}>Biblioteca de letras</button>
    {open && <div className="mt-2 grid min-w-0 gap-2 rounded-2xl border p-3">
      <input className={input} placeholder="Título, artista ou trecho" aria-label="Pesquisar letras" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className={input} aria-label="Categoria da letra" value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">Todas as categorias</option>
        {[...new Set(songs.map(s=>s.category))].map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}
      </select>
      <button className={button} aria-pressed={favorites} onClick={()=>setFavorites(!favorites)}>★ Favoritas</button>
      <p className="text-sm">{results.length} resultados · Abra sem tocar. As cópias locais ficam disponíveis sem rede com o app aberto.</p>
      {error && <p role="alert">Não foi possível salvar o favorito.</p>}
      <div className="max-h-72 overflow-auto">
        {results.map(({song,star,offline})=><div key={song.id} className="flex items-center gap-2 border-t py-1">
          <button className="min-h-12 min-w-0 flex-1 text-left [overflow-wrap:anywhere]" onClick={()=>select(song)}>
            {song.title}<small className="block">{song.artist} {offline?"· Cópia local":""}</small>
          </button>
          <button className={button} aria-label={"Favoritar "+song.title} aria-pressed={star} onClick={()=>{
            setError(!save(lyricKey(song,"star"),star?null:"1"));
            refresh(n=>n+1);
          }}>{star?"★":"☆"}</button>
        </div>)}
      </div>
      {selected && <Reader song={selected} email={email} version="voz" live={false} close={()=>{select(null);refresh(n=>n+1);}}/>}
    </div>}
  </div>;
}

class LyricsBoundary extends Component<{children: ReactNode}, {failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() {
    return this.state.failed
      ? <button className={button} onClick={()=>this.setState({failed:false})}>Letras indisponíveis · Tentar novamente</button>
      : this.props.children;
  }
}

export function LiveLyrics(props: Props & {compact?:boolean;fontSize?:number}) {
  return <LyricsBoundary><LivePanel {...props}/></LyricsBoundary>;
}

export function LyricLibrary(props: {songs:Song[];email:string}) {
  return <LyricsBoundary><LibraryPanel {...props}/></LyricsBoundary>;
}
