import {useQueryClient} from "@tanstack/react-query";
import {archiveTracks} from "@/lib/local-parts";
import {identify} from "@/lib/song-parts";
import {Catalog} from "./catalog";
import {unpack} from "@/lib/cancoes";
import { AudioBatch } from "./audio-batch";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { SongFormDialog } from "@/components/song-form-dialog";
import { Button } from "@/components/ui/button";
import { MAX_AUDIO_MB, type Variant } from "@/lib/library";
import { libraryCategories as categoriesFor, getMeeting, LIBRARY_MEETINGS as MEETINGS } from "@/lib/meetings";
import { sharedSelection, allowed, audioTitle, inbox, pendingKey, ticketPattern, type Entry } from "@/lib/audio-inbox";

export function AudioInbox({user, titles, initialMeeting}: {user:string; titles:string[]; initialMeeting:string}) {
  const queryClient=useQueryClient();
  const {hash} = useLocation();
  const navigate = useNavigate();
  const autoKey="bluana:arquivar-versoes:"+user;
  const [autoParts,configure]=useState(false);
  useEffect(()=>{try{configure(localStorage.getItem(autoKey)==="on");}catch{/* armazenamento desativado */}},[autoKey]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, select] = useState<Entry | null>(null);
  const [meeting, choose] = useState(initialMeeting);
  const [category, setCategory] = useState("");
  const [variant, setVariant] = useState<Variant>("voz");
  const [message, say] = useState("");
  const [selection, setSelection] = useState<Set<string>>();
  const [batch, showBatch] = useState(false);
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const destination = getMeeting(meeting);
  const field = "block min-h-11 w-full min-w-0 rounded-xl border bg-card px-2 text-sm";

  useEffect(() => {
    let live = true;
    const fromUrl = ticketPattern.exec(hash)?.[1];
    let ticket = fromUrl;
    try { ticket ||= sessionStorage.getItem(pendingKey) ?? undefined; } catch { /* use hash */ }
    if(ticket)document.getElementById("library-import")?.setAttribute("open","");
    if (ticket === "invalido") say("Lote recusado. Compartilhe apenas arquivos de áudio válidos, sem links, até " + MAX_AUDIO_MB + " MB cada.");
    if (ticket === "falha") say("Não foi possível receber. Confira o espaço livre e tente de novo.");
    function refresh() {
      inbox(user, ticket ? {ticket} : {}).then(async rows => {
        if (!live) return;
        setEntries(rows);
        if (ticket) {
          if (ticket !== "falha" && ticket !== "invalido") {
            const ids = sharedSelection(rows, ticket);
            let automatic=false;
            try {automatic=localStorage.getItem(autoKey)==="on";} catch { /* opcional */ }
            if(automatic && ids.size){
              const count=await archiveTracks(user,rows.filter(e=>ids.has(e.id)));
              rows=await inbox(user);
              if(!live)return;
              setEntries(rows);
              const remaining=sharedSelection(rows,ticket);
              setSelection(remaining);
              showBatch(remaining.size>0);
              say(count+" versões guardadas em Meu catálogo. "+remaining.size+" para conferir na caixa.");
            } else
            if (ids.size) {
              setSelection(ids);
              showBatch(true);
              say("Recebidos agora: " + ids.size + ". Só os novos estão marcados. Você pode incluir os pendentes.");
            } else say("Compartilhamento indisponível. Confira a caixa ou compartilhe o arquivo novamente.");
          }
          try { sessionStorage.removeItem(pendingKey); } catch { /* optional */ }
          if (fromUrl) void navigate({to:"/biblioteca", search:true, hash:"", replace:true});
          ticket = undefined;
        }
      }).catch(() => { if (live) say("Não foi possível abrir a caixa. Confira o armazenamento do navegador."); });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => { live=false; window.removeEventListener("focus", refresh); };
  }, [user, hash, navigate,autoKey]);

  async function update(action: {add?: File[]; remove?: string}, saved=false) {
    setBusy(true);
    try {
      setEntries(await inbox(user, action));
      say(action.add ? "Arquivos recebidos. Confira o destino antes de salvar." : "");
    } catch {
      say(saved ? "Música salva, mas a cópia local permaneceu na caixa. Remova-a antes de repetir." :
        "Não foi possível atualizar a caixa. Confira o espaço livre.");
    } finally { setBusy(false); }
  }

  async function receive(files:File[],zip:boolean) {
    if(!files.length || busy || sending) return;
    setBusy(true);
    try {
      const list=zip ? await unpack(files[0]!) : files;
      const valid=list.filter(f=>allowed(f,MAX_AUDIO_MB));
      if(!valid.length) return say("Nenhum áudio válido encontrado.");
      if(!window.confirm("Adicionar "+valid.length+" áudio(s) à caixa local? Confira se são de Canções IURD. O lote incluirá também os itens pendentes.")) return;
      setEntries(await inbox(user,{add:valid}));
      setSelection(undefined);
      showBatch(true);
      say("Confira as faixas antes de enviar.");
    } catch(err) {
      say(zip ? "Confira o ZIP sem senha. Limites de 100 áudios e 128 MB, inclusive após extração. "+(err instanceof Error ? err.message : "") : "Confira o espaço livre no aparelho.");
    } finally {setBusy(false);}
  }

  return <section className="my-4 space-y-3 rounded-2xl border border-primary/30 bg-card/60 p-4 text-sm">
    <h2 className="flex items-center gap-2 text-base font-bold"><Inbox className="size-5 text-primary"/>Caixa de entrada · {entries.length}</h2>
    <div className="space-y-2 rounded-xl border border-primary/20 p-3">
      <details><summary className="min-h-11 cursor-pointer font-semibold">Ajuda e canal Canções IURD</summary>
      <p className="text-muted-foreground">No canal, escolha a música e toque em Compartilhar → BluAna. Envie o arquivo de áudio. Se aparecer só o link, use o catálogo abaixo.</p>
      <Button asChild className="min-h-11 w-full">
        <a href="https://t.me/cancoesIURD" target="_blank" rel="noopener noreferrer">Importar do Telegram</a>
      </Button>
      <details><summary className="cursor-pointer py-2">BluAna não aparece ao compartilhar?</summary>
        <p>Instale o BluAna pelo Chrome no Android e abra o app uma vez. Se a opção continuar indisponível, selecione o áudio salvo no aparelho abaixo.</p>
      </details></details>
      <div id="library-folders" className="grid gap-2 sm:grid-cols-2 scroll-mt-28">
        {["Pasta","ZIP"].map(mode=><label key={mode} className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground focus-within:ring-2">
          Importar {mode}
          <input type="file" disabled={busy || sending} multiple={mode==="Pasta"}
            ref={node=>{if(node && mode==="Pasta") node.setAttribute("webkitdirectory","");}}
            accept={mode==="ZIP"?".zip":undefined}
            className="absolute inset-0 h-full w-full opacity-0"
            onChange={e=>{
              const files=Array.from(e.currentTarget.files??[]);
              e.currentTarget.value="";
              void receive(files,mode==="ZIP");
            }}/>
        </label>)}
      </div>
      <p className="text-xs text-muted-foreground">ZIP sem senha até 128 MB e 100 áudios. Se o celular não abrir pastas, selecione vários arquivos abaixo.</p>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={autoParts} onChange={e=>{
          const on=e.target.checked;
          try{localStorage.setItem(autoKey,on?"on":"off");configure(on);}
          catch{say("Não foi possível salvar a preferência.");}
        }}/>Guardar versões compartilhadas com sigla automaticamente neste aparelho
      </label>
      <Catalog onPlan={()=>void queryClient.invalidateQueries({queryKey:["setlist_items"]})} onRegistered={()=>void queryClient.invalidateQueries({queryKey:["songs"]})} user={user} titles={titles} onFilesChanged={()=>void update({})}/>

    </div>
    <label className="block">
      <span className="font-semibold">Adicionar áudios deste aparelho</span>
      <input id="library-files" type="file" multiple disabled={busy || sending} accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.webm,.opus"
        className="mt-1 block w-full min-w-0 max-w-full truncate file:mr-2 file:min-h-11 file:rounded-xl file:bg-primary file:px-3 file:text-primary-foreground"
        onChange={e=>{
          const files = Array.from(e.target.files ?? []);
          e.target.value="";
          if (!files.length) return;
          if (!files.every(f=>allowed(f, MAX_AUDIO_MB))) {
            say("Nenhum arquivo adicionado. Escolha apenas áudios não vazios até "+MAX_AUDIO_MB+" MB cada.");
            return;
          }
          void update({add:files});
        }}/>
    </label>
    <p role="status">{busy ? "Atualizando caixa…" : message}</p>
    {entries.some(e=>identify(e.file.name).part) && <Button disabled={busy || sending} className="min-h-11 w-full" onClick={async()=>{
      setBusy(true);
      try{
        const count=await archiveTracks(user,entries);
        setEntries(await inbox(user));
        say(count+" versões guardadas no catálogo offline. Repetições e arquivos sem sigla ficam na caixa.");
      }catch{say("Confira o espaço disponível e tente novamente.");}finally{setBusy(false);}
    }}>Organizar versões offline ({entries.filter(e=>identify(e.file.name).part).length})</Button>}
    {(!!entries.length || batch) && <Button disabled={busy || sending} variant="outline" onClick={()=>{setSelection(undefined);showBatch(!batch);}}>
      {batch ? "Voltar ao envio individual" : "Organizar e enviar em lote"}
    </Button>}
    {batch && <AudioBatch key={selection?.values().next().value ?? "manual"} selection={selection} user={user} entries={entries} titles={titles} initial={{meeting,category}} setEntries={setEntries} sending={sending} setSending={setSending} busy={busy}/>}
    {!!entries.length && !batch && <>
      <p>As cópias ficam neste navegador até você salvar ou remover. Escolha o destino uma vez e revise cada faixa.</p>
      <div className="grid min-w-0 gap-2 sm:grid-cols-3">
        <label className="min-w-0">Reunião
          <select className={field} value={meeting} onChange={e=>{choose(e.target.value);setCategory("");}}>
            <option value="">Escolher na ficha</option>
            {MEETINGS.map(m=><option key={m.id} value={m.id}>{m.day} · {m.name}</option>)}
          </select>
        </label>
        <label className="min-w-0">Categoria
          <select className={field} disabled={!destination} value={category} onChange={e=>setCategory(e.target.value)}>
            <option value="">Sem categoria</option>
            {destination && categoriesFor(destination).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className="min-w-0">Versão
          <select className={field} value={variant} onChange={e=>setVariant(e.target.value as Variant)}>
            <option value="voz">Voz</option><option value="fundo">Fundo</option><option value="refrao">Refrão</option>
          </select>
        </label>
      </div>
      <ul className="max-h-96 overflow-y-auto">
        {entries.map(entry=><li key={entry.id} className="flex flex-wrap items-center gap-2 border-t py-3">
          <div className="min-w-0 basis-40 grow [overflow-wrap:anywhere]">
            <p>{entry.file.name}</p>
            <p className="text-xs text-muted-foreground">{(entry.file.size/1048576).toFixed(2)} MB</p>
            {titles.some(t=>t.trim().toLowerCase()===audioTitle(entry.file.name).toLowerCase()) &&
              <p className="text-amber-300">Já existe um título igual na biblioteca.</p>}
          </div>
          <Button disabled={busy} onClick={()=>select(entry)}>Revisar</Button>
          <Button disabled={busy} variant="outline" onClick={()=>{
            if(window.confirm("Remover da caixa local? "+entry.file.name)) void update({remove:entry.id});
          }}>Remover</Button>
        </li>)}
      </ul>
    </>}
    {selected && <SongFormDialog open song={null} onOpenChange={open=>{if(!open)select(null);}}
      received={{file:selected.file,title:audioTitle(selected.file.name),variant}}
      defaults={destination ? {meetings:[destination.id], category} : null}
      onSaved={()=>{void update({remove:selected.id},true);}}/>}
  </section>;
}
