import {syncCatalog} from "@/lib/telegram.functions";
import {useState} from "react";
import {post} from "@/lib/cancoes";
import {key} from "@/lib/audio-batch";
import {Button} from "@/components/ui/button";

type Item={title:string;link:string};

export function Catalog({user,titles}:{user:string;titles:string[]}) {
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
  const [syncing,busy]=useState(false);
  async function sync(){
    if(syncing || !items) return;
    busy(true);
    try {
      const cursor=storage+":telegram";
      const saved=JSON.parse(localStorage.getItem(cursor)??"null");
      const offset=saved?.expires>Date.now()?saved.offset:0;
      const result=await syncCatalog({data:{offset}});
      if(!result.page) return say(result.error);
      if(localStorage.getItem(storage)!==null && JSON.stringify(items)!==localStorage.getItem(storage)){
        return say("O catálogo mudou em outra aba. Reabra a biblioteca.");
      }
      const links=new Set(items.map(item=>item.link));
      const fresh=result.page.items.filter(item=>!links.has(item.link));
      if(fresh.length && !save([...fresh,...items])) return;
      if(result.page.offset) localStorage.setItem(cursor,JSON.stringify({offset:result.page.offset,expires:Date.now()+86400000}));
      else localStorage.removeItem(cursor);
      search("");
      say("Novos links: "+fresh.length+". "+(result.more?"Sincronize novamente para ver o próximo lote.":"Catálogo conferido."));
    } catch {say("Falha ao sincronizar. Confira sua conexão e o armazenamento local.");}
    finally {busy(false);}
  }
  if(!items) return <p>Catálogo local indisponível.</p>;
  return <details>
    <summary className="cursor-pointer py-3 font-semibold">Meu catálogo · {items.length}</summary>
    <p>Os links ficam neste navegador. Limpar os dados do site apaga a lista.</p>
    <div className="my-3 space-y-2 rounded-xl border p-3">
      <strong>Bot do Telegram</strong>
      <p>Encaminhe ao bot uma publicação de Canções IURD com a origem visível ou envie o link da publicação. Sincronize em até 24 horas neste aparelho.</p>
      <Button type="button" disabled={syncing} onClick={()=>void sync()}>{syncing?"Consultando…":"Sincronizar títulos e links"}</Button>
      <p>Para ouvir no BluAna, adicione o arquivo de áudio à caixa de entrada.</p>
      <details><summary>Configuração privada</summary>
        <p>Use um bot exclusivo criado pelo @BotFather. No servidor, configure TELEGRAM_BOT_TOKEN, TELEGRAM_OWNER_ID (seu ID numérico no Telegram) e BLUANA_OWNER_ID (seu ID abaixo). Guarde o token apenas nos segredos do servidor.</p>
        <p className="break-all">ID do BluAna: {user}</p>
      </details>
    </div>
    <form className="my-3 grid gap-2" onSubmit={e=>{
      e.preventDefault();
      const form=e.currentTarget;
      const data=new FormData(form);
      const title=String(data.get("title")).trim();
      const link=post(String(data.get("link")));
      if(!title || !link) return say("Informe um título e o link de uma publicação de Canções IURD.");
      if(items.some(i=>i.link===link)) return say("Link já cadastrado.");
      if(save([{title,link},...items])) {form.reset();search("");}
    }}>
      <input required className={field} name="title" maxLength={180} placeholder="Título da música" aria-label="Título"/>
      <input required className={field} name="link" type="url" placeholder="https://t.me/cancoesIURD/123" aria-label="Link da publicação"/>
      <Button disabled={syncing} type="submit">Guardar link</Button>
    </form>
    <p role="status">{message}</p>
    {!!items.length && <input className={field+" w-full"} aria-label="Buscar no catálogo" placeholder="Buscar no catálogo" value={query} onChange={e=>search(e.target.value)}/>}
    <ul className="max-h-72 overflow-auto">{items.filter(i=>key(i.title).includes(key(query))).map(item=>
      <li key={item.link} className="flex items-center justify-between gap-2 border-b py-2">
        <div className="min-w-0 [overflow-wrap:anywhere]"><a className="text-primary underline" target="_blank" rel="noopener noreferrer" href={item.link}>{item.title}</a>
        <p>{known.has(key(item.title))?"Título na biblioteca":"Somente link"}</p></div>
        <Button disabled={syncing} variant="outline" onClick={()=>{if(confirm("Remover o link de "+item.title+"?")) save(items.filter(i=>i!==item));}}>Remover</Button>
      </li>)}</ul>
  </details>;
}
