import {toast} from "sonner";
import {syncCatalog,importDirectAudio,syncStudio} from "@/lib/telegram.functions";
import {useState,useRef,useEffect,useCallback} from "react";
import {post} from "@/lib/cancoes";
import {key} from "@/lib/audio-batch";
import {Button} from "@/components/ui/button";

import {combine,type CatalogItem as Item} from "@/lib/song-cards";
import {SongCards} from "./song-cards";

export function Catalog({user,titles,onFilesChanged,onRegistered,onPlan}:{onPlan?:()=>void;onRegistered?:()=>void;user:string;titles:string[];onFilesChanged?:()=>void}) {
  const planCallback=useRef(onPlan);
  planCallback.current=onPlan;
  const [studioError,warnStudio]=useState(false);
  const registered=useRef(onRegistered);
  registered.current=onRegistered;
  const [transfer,progress]=useState("");
  const storage="bluana:catalogo:"+user;
  const [items,set]=useState<Item[]|null>(()=>{
    try {
      const data=JSON.parse(localStorage.getItem(storage)??"[]");
      if(Array.isArray(data) && data.every(x=>typeof x?.title==="string" && typeof x.link==="string" && x.link && post(x.link)===x.link)) return data;
    } catch { /* Storage unavailable */ }
    return null;
  });
  const [query,search]=useState("");
  const [message,say]=useState("");
  const known=new Set(titles.map(key));
  const field="min-h-11 min-w-0 rounded-xl border bg-card px-3";
  function save(next:Item[]) {
    try {
      localStorage.setItem(storage,JSON.stringify(next));
      set(next);
      say("Catálogo atualizado.");
      return true;
    } catch {say("Não foi possível salvar neste navegador.");return false;}
  }
  const [confirming,ask]=useState(false);
  const feedback=useRef<HTMLDivElement>(null);
  const [activation,report]=useState("");
  const [activating,setActivating]=useState(false);
  useEffect(()=>{
    if(confirming || activation) feedback.current?.scrollIntoView({block:"nearest"});
  },[confirming,activation]);
  const [live,setLive]=useState(false);
  const [syncing,busy]=useState(false);
  const active=useRef(false);
  const alive=useRef(false);
  const panel=useRef<HTMLDetailsElement>(null);
  const retryAt=useRef(0);
  const [automatic,toggle]=useState(()=>{
    try {return localStorage.getItem(storage+":auto")!=="off";} catch {return false;}
  });
  const sync=useCallback(async (manual=false,enable=false)=>{
    const notify=(message:string)=>{say(message);if(manual&&!enable)toast(message);if(enable) report(message);};
    if(enable && active.current) return report("Atualização em andamento. Aguarde e toque novamente.");
    if(manual && active.current)return notify("Sincronização em andamento.");
    if(active.current || (!manual && Date.now()<retryAt.current)) return;
    if(!navigator.onLine) return notify("Sem internet. O catálogo será atualizado ao reconectar.");
    active.current=true;
    busy(true);
    if(enable){setActivating(true);report("Verificando a conexão com o Telegram…");}
    let added=0;
    let interactive=false;
    let pendingAudio=false;
    try {
      const cursor=storage+":telegram";
      for(let page=0;page<5;page++){
        if(!alive.current) return;
        const saved=JSON.parse(localStorage.getItem(cursor)??"null");
        const offset=saved?.expires>Date.now()?saved.offset:0;
        const liveKey=storage+":bot";
        const liveOffset=Number(localStorage.getItem(liveKey)||0);
        let timer:number|undefined;
        const pending=syncCatalog({data:{offset,liveOffset,...(enable && page===0?{enable:true}:{})}});
        const result=await Promise.race([pending,new Promise<never>((_,reject)=>{
          timer=window.setTimeout(()=>reject(new Error("catalog-timeout")),30000);
        })]).finally(()=>window.clearTimeout(timer));
        if(!alive.current) return;
        if(!result.page){
          const seconds=Number(result.error.match(/Aguarde (\d+) segundos/)?.[1]??60);
          retryAt.current=Date.now()+seconds*1000;
          notify(result.error);
          return;
        }
        if(enable && result.live!==true){
          setLive(false);
          return report("O servidor não confirmou o menu. Tente ativar novamente.");
        }
        const current=JSON.parse(localStorage.getItem(storage)??"[]") as Item[];
        if(!Array.isArray(current) || !current.every(i=>typeof i?.title==="string" && typeof i.link==="string" && !!i.link && post(i.link)===i.link))
          return notify("Confira o catálogo local antes de sincronizar.");
        const links=new Set(current.map(item=>item.link));
        const fresh=result.page.items.filter(item=>item.link && !links.has(item.link));
        const next=combine(current,result.page.items);
        pendingAudio ||= !!result.pendingAudio;
        interactive=!!result.live;
        setLive(interactive);
        if(result.page.items.length){
          localStorage.setItem(storage,JSON.stringify(next));
          added+=fresh.length;

        }
        set(next);
        // Só confirmar o lote ao Telegram depois de gravar no aparelho.
        if(result.live){
          if(result.page.offset>liveOffset)localStorage.setItem(liveKey,String(result.page.offset));
        } else if(result.page.offset>offset)
          localStorage.setItem(cursor,JSON.stringify({offset:result.page.offset,expires:Date.now()+86400000}));
        else if(!result.page.offset && !offset) localStorage.removeItem(cursor);
        if(!result.more || result.page.offset<=(result.live?liveOffset:offset)) break;
      }
      if(pendingAudio && !enable){

        let count=0;
        let blocked=false;
        try{
          for(;count<10&&alive.current;count++){
            progress("Cadastrando áudio "+(count+1)+" na Biblioteca…");
            const imported=await importDirectAudio();
            if("issue" in imported&&imported.issue){
              blocked=true;
              if("registered" in imported&&imported.registered)registered.current?.();
              if(alive.current){
                progress(imported.issue);
                if(manual)toast.error(imported.issue);
              }
              break;
            }
            if(!imported.title)break;
            if(alive.current)progress("✓ "+imported.title+" · "+(count+1)+" confirmado(s)");
            registered.current?.();
          }
          if(alive.current&&count)toast.success(count===1?"1 áudio registrado na biblioteca":count+" áudios registrados na biblioteca");
          if(alive.current&&!blocked)progress(count?"Áudios registrados na Biblioteca nesta atualização · "+count:"");
        }catch{
          if(alive.current&&manual)toast.error("Sem resposta do servidor de cadastro. Confira a conexão e entre novamente.");
          if(alive.current)progress("Sem resposta do servidor de cadastro. Confira a conexão e entre novamente.");
        }
      }
      if(interactive&&!enable&&alive.current&&planCallback.current){
        try{
          const result=await syncStudio();
          if(alive.current){
            warnStudio(false);
            if(result.edited){
              registered.current?.();
              if(result.edited==="saved")toast.success("Alteração do Telegram salva na Biblioteca.");
              else toast.error("A música mudou. Confira a ficha antes de editar novamente.");
            }
            if(result.applied){
              planCallback.current?.();
              toast.success(result.count?"Roteiro atualizado · "+result.count+" novas músicas":"Nenhuma faixa nova disponível para acrescentar.");
            }
          }
        }catch{if(alive.current)warnStudio(true);}
      }
      retryAt.current=0;
      if(added&&!manual)toast(added===1?"1 link recebido do Telegram":added+" links recebidos do Telegram");
      if(!pendingAudio||enable)notify(enable?"Menu ativado. Abra o bot e envie /start.":added?"Novos links do Telegram: "+added:manual?"Nenhum link novo. Envie ao bot o link de uma publicação específica.":"Catálogo conferido.");
    } catch (error) {
      if(alive.current && error instanceof Error && error.message==="catalog-timeout") return notify("Sem resposta após 30 segundos. Confira a internet e tente novamente.");
      retryAt.current=Date.now()+60000;
      if(alive.current) notify("Falha ao sincronizar. Confira sua conexão e o armazenamento local.");
    } finally {
      active.current=false;
      if(alive.current){busy(false);setActivating(false);}
    }
  },[storage]);
  useEffect(()=>{
    const run=()=>void sync(true);
    window.addEventListener("bluana-sync-now",run);
    return ()=>window.removeEventListener("bluana-sync-now",run);
  },[sync]);
  const available=items!==null;
  useEffect(()=>{
    alive.current=true;
    return ()=>{alive.current=false;};
  },[]);
  useEffect(()=>{
    if(confirming || !automatic || !available || !user) return;
    let timer:number;
    function schedule(){
      window.clearTimeout(timer);
      if(!document.hidden) timer=window.setTimeout(()=>void sync(),400);
    }
    schedule();
    const interval=window.setInterval(schedule,45000);
    window.addEventListener("focus",schedule);
    window.addEventListener("online",schedule);
    document.addEventListener("visibilitychange",schedule);
    return ()=>{
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener("focus",schedule);
      window.removeEventListener("online",schedule);
      document.removeEventListener("visibilitychange",schedule);
    };
  },[confirming,automatic,available,user,sync]);
  if(!items) return <p>Catálogo local indisponível.</p>;
  return <>
  {transfer&&<p role="status" className="rounded-xl bg-primary/10 p-3">{transfer}</p>}
  <details id="library-catalog" ref={panel} className="scroll-mt-28">
    <summary className="cursor-pointer py-3 font-semibold">Meu catálogo · {items.length} {syncing?"· Atualizando…":automatic?"· Automático":""}</summary>
    <p>Os links ficam neste navegador. Limpar os dados do site apaga a lista.</p>
    <div className="my-3 space-y-2 rounded-xl border p-3">
      <strong>Bot do Telegram</strong>
      {studioError&&<p role="status">O painel do bot não foi atualizado. Tente sincronizar novamente.</p>}
      <p>Com o menu ativo, a sincronização compartilha um resumo privado das músicas recentes com o bot e aplica roteiros confirmados.</p>
      <p>Envie um arquivo seu de até 20 MB diretamente ao bot. Abra a Biblioteca para cadastrar. Sem destino selecionado, ele entra em Reuniões especiais. Links e encaminhamentos ficam no catálogo.</p>

      <div ref={feedback} className="space-y-2 scroll-my-32">
        {confirming ? <>
          <p>Ativar o menu do @BluanaMusicbot? Títulos, links e letras ficam na fila privada da Cloudflare até a sincronização, por cerca de 7 dias.</p>
          <Button type="button" className="w-full" disabled={syncing} onClick={()=>{ask(false);void sync(true,true);}}>{syncing?"Aguarde a atualização…":"Confirmar ativação"}</Button>
          <Button type="button" variant="outline" className="w-full" onClick={()=>ask(false)}>Cancelar</Button>
        </> : <Button type="button" disabled={syncing} className="w-full" onClick={()=>{report("");ask(true);}}>
          {activating?"Ativando…":live?"Verificar e reativar menu":"Ativar menu do bot"}
        </Button>}
        <div role="status" aria-live="polite" aria-atomic="true">
          {activation && <p className="rounded-xl border bg-muted p-3 font-medium">{activation}</p>}
        </div>
        {live && !activating && !confirming && <a className="block min-h-11 py-2 underline" href="https://t.me/BluanaMusicbot" target="_blank" rel="noopener noreferrer">Abrir o bot · envie /start</a>}
      </div>
      <p>Escolha dia e etapa. P = piano, PR = refrão piano, B = bateria, BR ou RB = refrão bateria, R = refrão e F = fundo.</p>
      <p>Encaminhe ao bot uma publicação de um grupo ou canal. Se a origem estiver oculta, use “Copiar link” na mensagem e envie ao bot. Convites não funcionam. Abra a Biblioteca neste aparelho em até 24 horas. Não precisa colar o link aqui.</p>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={automatic} onChange={e=>{const on=e.target.checked;toggle(on);try{localStorage.setItem(storage+":auto",on?"on":"off");}catch{say("Preferência válida só nesta tela.");}}}/>Atualizar automaticamente</label>
      <Button type="button" disabled={syncing} onClick={()=>void sync(true)}>{syncing?"Consultando…":"Atualizar agora"}</Button>
      <p>Para ouvir, use Adicionar versões do aparelho. Guarde os originais. Limpar os dados do site remove as cópias locais.</p>
      <details><summary>Configuração privada</summary>
        <p>Use um bot exclusivo criado pelo @BotFather. No servidor, configure TELEGRAM_BOT_TOKEN, TELEGRAM_OWNER_ID (seu ID numérico no Telegram) e BLUANA_OWNER_ID (seu ID abaixo). Guarde o token apenas nos segredos do servidor.</p>
        <p className="break-all">ID do BluAna: {user}</p>
      </details>
    </div>
    <details><summary className="cursor-pointer py-2">Adicionar link manualmente (opcional)</summary>
    <form className="my-3 grid gap-2" onSubmit={e=>{
      e.preventDefault();
      const form=e.currentTarget;
      const data=new FormData(form);
      const title=String(data.get("title")).trim();
      const link=post(String(data.get("link")));
      if(!title || !link) return say("Informe um título e o link de uma mensagem de grupo ou canal do Telegram.");
      if(items.some(i=>i.link===link)) return say("Link já cadastrado.");
      if(save([{title,link},...items])) {form.reset();search("");}
    }}>
      <input required className={field} name="title" maxLength={180} placeholder="Título da música" aria-label="Título"/>
      <input required className={field} name="link" type="url" placeholder="https://t.me/cancoesIURD/123" aria-label="Link da publicação"/>
      <Button disabled={syncing} type="submit">Guardar link</Button>
    </form></details>
    <p role="status">{message}</p>
    {<input className={field+" w-full"} aria-label="Buscar no catálogo" placeholder="Buscar no catálogo" value={query} onChange={e=>search(e.target.value)}/>}
    <SongCards user={user} items={items} query={query} busy={syncing} known={known}
      changed={onFilesChanged} rename={(link,title,part)=>save(items.map(item=>item.link===link?{...item,title,part}:item))} remove={link=>save(items.filter(i=>i.link!==link))}/>
  </details></>;
}
