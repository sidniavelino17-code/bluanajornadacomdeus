import {AccountCode,CoordinatorHome,ManageCoordinators} from "./coordinator";
import {Link} from "@tanstack/react-router";
import {lazy,Suspense} from "react";
const Designer = lazy(()=>import("./blue-designer").then(m=>({default:m.Designer})));
import {useState,useRef,useMemo} from "react";
import {Dialog,DialogContent,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {archive,card,defaults,empty,fresh,keyText,kinds,put,splitText,type Archive,type Item} from "@/lib/studio";
import {catalogRequest} from "@/lib/studio.functions";

import {useStudio} from "./studio-store";

const nav=["Criar","Acervo","Importar","Personalizar","Pacotes","Segurança","Administração"];
const links=[["/","Início"],["/agenda","Agenda"],["/biblioteca","Biblioteca"],["/biblia","Bíblia"],["/dicas-de-fe","Dicas de Fé"],["/ajustes","Ajustes"],["/dinamicas","Brincadeiras"],["/mensagens","Palavra"],["/tocando","Tocando"]];
const btn="min-w-0 max-w-full whitespace-normal [overflow-wrap:anywhere] rounded-xl border bg-secondary px-3 py-2 text-sm font-semibold disabled:opacity-50";
const blue="min-w-0 max-w-full whitespace-normal [overflow-wrap:anywhere] rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50";
const box="block w-full min-w-0 rounded-xl border bg-background p-3 text-base";
function dataUrl(file:File){
 return new Promise<string>((resolve,reject)=>{
  const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(r.error);r.readAsDataURL(file);
 });
}
function CatalogEntry({item,children}:{item:Item;children:import("react").ReactNode}){
 const [open,setOpen]=useState(false);
 return <details className="min-w-0 rounded-xl border bg-background p-3 [overflow-wrap:anywhere]" onToggle={event=>{
  if(event.target===event.currentTarget)setOpen(event.currentTarget.open);
 }}>
  {children}
  {open&&<Preview x={item}/>}
 </details>
}
function Preview({x}:{x:Item}){
 return <article className="space-y-3 rounded-xl border-l-4 bg-card p-4 text-sm" style={{borderColor:x.color}}>
  <p className="text-xs text-muted-foreground">{[x.type,x.folder,x.pack,x.people,x.time].filter(Boolean).join(" · ")}</p>
  <h3 className="text-lg font-bold" style={{color:x.color}}>{x.title}</h3>
  <p>{x.goal}</p>{x.materials&&<p>Materiais — {x.materials}</p>}
  {x.free&&<p>Alternativa — {x.free}</p>}
  <p className="whitespace-pre-wrap">{x.body}</p>
  {x.answer&&<details><summary>Mostrar resposta</summary>{x.answer}</details>}
  {x.tip&&<p>{x.tip}</p>}
  {x.media.map((src,i)=>src.startsWith("data:image/")?<img key={i} src={src} alt={x.title} loading="lazy" decoding="async" className="max-h-64 rounded-xl"/>:src.startsWith("data:video/")?<video key={i} className="w-full" src={src} controls preload="none"/>:<audio key={i} className="w-full" src={src} controls preload="none"/>)}
 </article>
}
function transfer(value:Archive,share=false){
 const file=new File([JSON.stringify(value)],"BluAna-estudio.json",{type:"application/json"});
 if(share&&navigator.canShare?.({files:[file]})){void navigator.share({files:[file]}).catch(()=>{});return}
 const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
export function Studio({source,label="Estúdio BluAna",folder,tiles=false}:{source?:Item;label?:string;folder?:string;tiles?:boolean}){
 const [open,toggle]=useState(false);
 return <><button className={source?btn:blue+" w-full"} onClick={()=>toggle(true)}>{label}</button>
 <Dialog open={open} onOpenChange={toggle}>{open&&<DialogContent className="flex max-h-[92dvh] w-[96vw] flex-col overflow-hidden rounded-2xl p-4 sm:max-w-2xl">
  <DialogTitle>Estúdio BluAna</DialogTitle><DialogDescription>Criações pessoais neste aparelho</DialogDescription>
  <Workspace source={source} folder={folder} tiles={tiles}/>
 </DialogContent>}</Dialog></>
}
export function HomeStudio({first=false}:{first?:boolean}){
 const {a}=useStudio();
 return <div className="grid gap-2">
  {first&&<><CoordinatorHome/><Studio/><div className="grid grid-cols-2 gap-2"><Link className={btn+" text-center"} to="/assistente">Assistente</Link><Suspense fallback={<span className={btn}>Carregando Designer…</span>}><Designer/></Suspense></div></>}
  {a.look.tabs.filter(t=>t.visible&&t.first===first).map((t,i)=><div key={i} className="rounded-xl border-l-4 pl-2" style={{borderColor:t.color}}><Studio label={t.icon+" "+t.name} folder={t.folder} tiles={t.grid}/></div>)}
 </div>
}
function Workspace({source,folder,tiles}:{source?:Item;folder?:string;tiles:boolean}){
 const {a,all,save,status,ready,official,update,offline}=useStudio();
 const [selectedPage,go]=useState(source?0:1);
 const page=selectedPage===6&&official?.admin!==true?1:selectedPage;
 const [entry,set]=useState<Item>(()=>source&&source.id===a.draft?.id?a.draft:source??a.draft??fresh());
 const [notice,say]=useState("");
 const [search,find]=useState("");
 const [filter,choose]=useState(folder??"");
 const [pack,group]=useState("");
 const [text,write]=useState("");
 const [kind,type]=useState<Item["type"]>("Brincadeira");
 const [category,categorize]=useState("");
 const [pending,review]=useState<Item[]>([]);
 const [backup,restore]=useState<Archive|null>(null);
 const [preview,show]=useState(false);
 const [busy,wait]=useState(false);
 const [tabName,nameTab]=useState("");
 const [topic,topicSet]=useState("");
 const history=useRef<Item[]>([]);
 const scroll=useRef<HTMLDivElement>(null);
 const look=a.look;
 const personalIds=useMemo(()=>new Set(a.items.map(item=>item.id)),[a.items]);
 const folders=Array.from(new Set(all.map(x=>x.folder).filter(Boolean)));
 const packs=Array.from(new Set(all.map(x=>x.pack).filter(Boolean)));
 function change(p:number){go(p);say("");scroll.current?.scrollTo?.(0,0)}
 function config(p:Partial<typeof look>){save(v=>({...v,look:{...v.look,...p}}))}
 function edit(x:Item){
  if(a.draft&&a.draft.id!==x.id&&!confirm("Substituir o rascunho atual?"))return;
  history.current=[];set(x);show(false);change(0);save(v=>({...v,draft:x}));
 }
 function patch(p:Partial<Item>,remember=true){
  if(a.draft&&entry.id!==a.draft.id&&!confirm("Substituir o rascunho atual?"))return;
  if(remember)history.current=[entry,...history.current].slice(0,40);
  const x={...entry,...p};set(x);save(v=>({...v,draft:x}));
 }
 function commit(){
  if(entry.type==="Brincadeira"&&!entry.body.trim()){say("Adicione pelo menos um passo.");return}
  if(!entry.title.trim()||!card.safeParse(entry).success){say("Confira o título e os arquivos.");return}
  if(all.some(x=>x.id!==entry.id&&keyText(x.title)===keyText(entry.title))&&!confirm("Já existe esse título. Salvar outra versão separada?"))return;
  save(v=>put(v,entry));find("");choose("");change(1);say("Conteúdo salvo no acervo pessoal.");
 }
 async function attach(file:File,wall=false){
  wait(true);
  try{
   const url=await dataUrl(file);
   if(wall){
    if(!/^data:image\/(jpeg|png|webp);/.test(url))throw Error();
    config({background:url});
   }else{
    const media=[...entry.media,url];card.parse({...entry,media});patch({media});
   }
  }catch{say("Confira o formato do arquivo e o espaço disponível.")}finally{wait(false)}
 }
 async function read(file:File){
  wait(true);review([]);restore(null);say("Lendo arquivo…");
  try{
   if(/\.json$/i.test(file.name)){
    const v=archive.parse(JSON.parse(await file.text()));restore(v);review(v.items);say("Revise o pacote antes de importar.");return
   }
   const raw=/\.pdf$/i.test(file.name)?await (await import("@/lib/studio-pdf")).extract(file):await file.text();
   write(raw);categorize(file.name.replace(/\.[^.]+$/,""));
   say(raw.trim()?"Confira o texto e separe os itens.":"Sem texto legível. Cole o conteúdo manualmente.");
  }catch{say("Não consegui ler o arquivo. Confira o formato ou cole o texto.")}finally{wait(false)}
 }
 async function publish(x:Item,remove=false){
  if(!official?.admin||!confirm((remove?"Retirar do acervo oficial":"Disponibilizar para todas as contas")+" — "+x.title+"?"))return;
  wait(true);
  try{update(await catalogRequest({data:{change:{item:x,remove,revision:official.revision}}}));say("Acervo oficial atualizado.")}
  catch{say("Não foi possível atualizar o acervo oficial. Recarregue e confira as permissões.")}finally{wait(false)}
 }
 function row(x:Item){
  const personal=personalIds.has(x.id);
  return <CatalogEntry key={x.id} item={x}>
    <summary className="cursor-pointer text-sm font-bold">{x.title} <small className="block font-normal">{x.folder} · {x.type} · {personal?"Pessoal":"Oficial"}</small></summary>
    <div className="flex flex-wrap gap-2">
     <button className={btn} onClick={()=>edit(x)}>Editar cópia pessoal</button>
     <button className={btn} onClick={()=>edit({...x,id:crypto.randomUUID(),title:x.title+" (cópia)"})}>Duplicar</button>
     {personal&&<button className={btn} onClick={()=>save(v=>({...v,items:v.items.filter(y=>y.id!==x.id),trash:[x,...v.trash]}))}>{x.id.startsWith("base:")?"Restaurar original":"Mover à lixeira"}</button>}
    </div>
  </CatalogEntry>
 }
 const needle=keyText(search);
 const matching=all.filter(x=>(!filter||x.folder===filter)&&(!needle||keyText([x.title,x.goal,x.body,x.pack,x.type].join(" ")).includes(needle)));
 const selected=all.filter(x=>x.pack===pack&&pack);
 const bundle={...empty(),items:selected};
 const field=(k:keyof Pick<Item,"title"|"folder"|"pack"|"people"|"time"|"goal"|"body"|"tip"|"answer"|"materials"|"free">,label:string,multi=false)=><label className="block text-sm">{label}
  {multi?<textarea rows={6} className={box} value={entry[k]} onChange={e=>patch({[k]:e.target.value})}/>:<input className={box} list={k==="pack"||k==="folder"?k:undefined} maxLength={k==="title"?220:undefined} value={entry[k]} onChange={e=>patch({[k]:e.target.value})}/>}
 </label>;
 if(!ready)return <p>{status}</p>;
 return <>
 <div className="flex shrink-0 gap-2 overflow-x-auto pb-1">{nav.map((n,i)=>i===6&&official?.admin!==true?null:<button aria-pressed={page===i} key={n} className={(page===i?blue:btn)+" shrink-0 max-w-[75vw]"} onClick={()=>change(i)}>{n}</button>)}</div>
 <div className="flex flex-wrap shrink-0 gap-2"><Link className={btn} to="/assistente">Assistente</Link><Suspense fallback={<span role="status">Carregando editor…</span>}><Designer theme={entry.title}/></Suspense></div>
 <p role="status" className="text-xs text-primary">{status} {notice} {offline&&"Acervo oficial indisponível. Seu acervo pessoal continua acessível."}</p>
 <div ref={scroll} className="min-h-0 space-y-3 overflow-y-auto overscroll-contain pb-5">
 <datalist id="folder">{folders.map(f=><option key={f}>{f}</option>)}</datalist>
 <datalist id="pack">{packs.map(f=><option key={f}>{f}</option>)}</datalist>
 {page===0&&<>
  <div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>edit(fresh())}>Novo</button>
  {a.draft&&<button className={btn} onClick={()=>edit(a.draft!)}>Rascunho</button>}
  <button className={btn} disabled={!history.current.length} onClick={()=>patch(history.current.shift()!,false)}>Desfazer</button>
  <button className={btn} onClick={()=>show(!preview)}>{preview?"Editar":"Prévia"}</button></div>
  {preview?<Preview x={entry}/>:<>
  <select aria-label="Tipo" disabled={entry.id.startsWith("base:")} className={box} value={entry.type} onChange={e=>patch({type:e.target.value as Item["type"]})}>{kinds.map(x=><option key={x}>{x}</option>)}</select>
  {field("title","Título")}
  <div className="grid grid-cols-2 gap-2">{field("folder","Pasta ou categoria")}{field("pack","Pacote")}</div>
  {(entry.type==="Brincadeira"||entry.id.startsWith("base:"))&&<>
    {field("people","Participantes, por exemplo 6 ou mais")}{field("time","Duração em minutos")}{field("materials","Materiais")}{field("free","Alternativa sem custo")}
    <div className="grid grid-cols-2 gap-2">{(["seconds","points"] as const).map(k=><label key={k}>{k==="seconds"?"Segundos":"Pontos por acerto"}<input type="number" className={box} value={entry[k]} onChange={e=>patch({[k]:Math.max(k==="seconds"?0:1,Math.min(k==="seconds"?3600:100,Math.floor(+e.target.value)))})}/></label>)}</div>
  </>}
  {field("goal","Objetivo ou tema")}{field("body",entry.type==="Brincadeira"?"Passos, um por linha":"Conteúdo",true)}
  {field("answer","Resposta opcional")}{field("tip","Notas e dicas")}
  <label className="flex gap-3">Cor do título<input type="color" value={entry.color} onChange={e=>patch({color:e.target.value})}/></label>
  <label className="block">Imagem, áudio ou vídeo<input type="file" className={box} disabled={busy} accept="image/*,audio/*,video/*" onChange={e=>{const f=e.target.files?.[0];if(f)void attach(f);e.target.value=""}}/></label>
  {entry.media.map((src,i)=><button key={i} className={btn} onClick={()=>patch({media:entry.media.filter((_,j)=>i!==j)})}>Remover {src.split(";")[0].slice(5)} {i+1}</button>)}
  <details className="rounded-xl border p-3"><summary>Assistente de criação</summary>
   <input className={box} placeholder="Tema" value={topic} onChange={e=>topicSet(e.target.value)}/>
   {["Que exemplo de "+(topic||"fé")+" você viu esta semana?","Como praticar "+(topic||"a gratidão")+" hoje?","Forme duplas e apresente o tema.\nPeça um exemplo de "+(topic||"união")+" a cada dupla.\nConvide o grupo a escolher uma ação para amanhã."].map(t=><button key={t} className={btn+" mt-2 text-left"} onClick={()=>patch({body:[entry.body,t].filter(Boolean).join("\n")})}>+ {t}</button>)}
  </details>
  </>}
  <button className={blue+" w-full"} disabled={busy} onClick={commit}>Salvar no meu acervo</button>
 </>}
 {page===1&&<>
  <button className={blue} onClick={()=>edit(fresh())}>+ Criar conteúdo</button>
  <input className={box} placeholder="Buscar no Estúdio" value={search} onChange={e=>find(e.target.value)}/>
  <select className={box} value={filter} onChange={e=>choose(e.target.value)}><option value="">Todas as pastas</option>{folders.map(x=><option key={x}>{x}</option>)}</select>
  <div className={tiles?"grid grid-cols-2 gap-2":"space-y-2"}>{matching.map(row)}</div>
  {!matching.length&&<p>Crie ou importe materiais aqui. Para adaptar uma dinâmica existente, abra a atividade em Brincadeiras e toque em Editar no Estúdio.</p>}
 </>}
 {page===2&&<>
  <p className="text-sm">PDF com texto, TXT ou pacote JSON. Para separar títulos manualmente, escreva ### antes de cada título.</p>
  <input className={box} type="file" disabled={busy} accept=".pdf,.txt,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);e.target.value=""}}/>
  {!backup&&<>
   <select className={box} value={kind} onChange={e=>type(e.target.value as Item["type"])}>{kinds.map(k=><option key={k}>{k}</option>)}</select>
   <input className={box} placeholder="Categoria" value={category} onChange={e=>categorize(e.target.value)}/>
   <textarea className={box} rows={6} value={text} placeholder="Cole ou revise o texto" onChange={e=>{write(e.target.value);review([])}}/>
   <button className={btn} disabled={!text.trim()} onClick={()=>{review(splitText(text,kind,category));say("Confira a divisão e remova o que não quiser.")}}>Separar e revisar</button>
  </>}
  {backup&&<button className={btn} onClick={()=>{if(confirm("Substituir todo o Estúdio pessoal, incluindo lixeira e configurações, pelo arquivo selecionado?")){save(()=>backup);restore(null);review([]);set(backup.draft??fresh());change(1)}}}>Restaurar backup completo</button>}
  {!!pending.length&&<>
   {pending.map((x,i)=><details key={i} className="rounded-xl border p-2"><summary>{i+1}. {x.title}</summary><Preview x={x}/><button className={btn} onClick={()=>review(pending.filter((_,j)=>i!==j))}>Excluir da importação</button></details>)}
   <button className={blue} onClick={()=>{
    const seen=new Set(all.map(x=>keyText(x.title)));
    const rows:Item[]=[];
    for(const x of pending){
     const title=keyText(x.title);if(!title||seen.has(title))continue;
     seen.add(title);rows.push({...x,id:crypto.randomUUID()});
    }
    save(v=>({...v,items:[...rows,...v.items]}));review([]);restore(null);write("");find("");choose("");change(1);
    say(rows.length+" importados. "+(pending.length-rows.length)+" títulos vazios ou repetidos ignorados.");
   }}>Importar sem repetir títulos</button>
  </>}
 </>}
 {page===3&&<>
  <h3 className="font-bold">Meu BluAna</h3>
  <p className="text-sm">Nomes e atalhos. A página inicial e os ajustes permanecem acessíveis. Use a paleta do cabeçalho para ordenar as abas.</p>
  {links.map(([url,label])=><label key={url} className="flex items-center gap-2">
   <input type="checkbox" disabled={url==="/"||url==="/ajustes"} checked={!look.hidden.includes(url)} onChange={e=>config({hidden:e.target.checked?look.hidden.filter(t=>t!==url):[...look.hidden,url]})}/>
   <input className={box} aria-label={label} placeholder={label} maxLength={16} value={look.labels[url]??""} onChange={e=>config({labels:{...look.labels,[url]:e.target.value}})}/>
  </label>)}
  <h3 className="font-bold">Ferramentas na Central da Brincadeira</h3>
  {["Player","Contagem","Placar","Materiais"].map(t=><label key={t} className="mr-3 inline-flex gap-2"><input type="checkbox" checked={!look.tools.includes(t)} onChange={e=>config({tools:e.target.checked?look.tools.filter(x=>x!==t):[...look.tools,t]})}/>{t}</label>)}
  <h3 className="font-bold">Abas na tela inicial</h3>
  <input className={box} placeholder="Nome da nova aba" maxLength={32} value={tabName} onChange={e=>nameTab(e.target.value)}/>
  <button className={btn} disabled={!tabName.trim()} onClick={()=>{config({tabs:[...look.tabs,{name:tabName,icon:"★",folder:"",first:true,visible:true,grid:false,color:"#58bcff"}]});nameTab("")}}>Criar aba</button>
  {look.tabs.map((t,i)=>{
   const modify=(p:Partial<typeof t>)=>config({tabs:look.tabs.map((x,j)=>i===j?{...x,...p}:x)});
   return <div key={i} className="space-y-2 rounded-xl border p-3">
    <input aria-label="Nome" className={box} value={t.name} maxLength={32} onChange={e=>modify({name:e.target.value})}/>
    <input aria-label="Ícone" className="w-16 rounded-lg bg-background p-2" maxLength={12} value={t.icon} onChange={e=>modify({icon:e.target.value})}/>
    <input type="color" aria-label="Cor" value={t.color} onChange={e=>modify({color:e.target.value})}/>
    <select className={box} value={t.folder} onChange={e=>modify({folder:e.target.value})}><option value="">Todo o acervo</option>{folders.map(f=><option key={f}>{f}</option>)}</select>
    {(["visible","grid","first"] as const).map((k,n)=><label key={k} className="mr-2"><input type="checkbox" checked={t[k]} onChange={()=>modify({[k]:!t[k]})}/>{["Visível","Grade","No topo"][n]}</label>)}
    <button className={btn} onClick={()=>config({tabs:look.tabs.filter((_,j)=>i!==j)})}>Excluir aba</button>
   </div>
  })}
  <label className="block">Fundo da página inicial<input className={box} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void attach(f,true)}}/></label>
  <input className={box} aria-label="Nome do perfil" value={look.name} onChange={e=>config({name:e.target.value})}/>
  <button className={blue} disabled={!look.name.trim()} onClick={()=>save(v=>({...v,profiles:[look,...v.profiles.filter(p=>p.name!==look.name)]}))}>Salvar perfil</button>
  {a.profiles.map((p,i)=><button className={btn} key={i} onClick={()=>config(p)}>Usar {p.name}</button>)}
  <button className={btn} onClick={()=>config(defaults())}>Restaurar visual do Estúdio</button>
 </>}
 {page===4&&<>
  <p>Ao editar um item, preencha Pacote com o mesmo nome para reunir músicas, mensagens e brincadeiras.</p>
  <select className={box} value={pack} onChange={e=>group(e.target.value)}><option value="">Escolha um pacote</option>{packs.map(p=><option key={p}>{p}</option>)}</select>
  {selected.map(row)}
  {!!selected.length&&<><button className={btn} onClick={()=>transfer(bundle)}>Exportar pacote</button><button className={blue} onClick={()=>transfer(bundle,true)}>Compartilhar</button></>}
 </>}
 {page===5&&<><AccountCode/>
  <p>O backup inclui dados pessoais, anexos e perfis do Estúdio neste navegador. Guarde o arquivo em local privado. Restaure em Importar.</p>
  <button className={blue} onClick={()=>transfer(a)}>Baixar backup do Estúdio</button>
  <h3>Lixeira · {a.trash.length}</h3>
  {a.trash.map(x=><button key={x.id} className={btn} onClick={()=>save(v=>put(v,x))}>Recuperar {x.title}</button>)}
  <h3>Últimas versões · {a.history.length}</h3>
  {a.history.map((x,i)=><details key={i}><summary>{x.title}</summary><Preview x={x}/><button className={btn} onClick={()=>save(v=>put(v,x))}>Restaurar versão</button></details>)}
 </>}
 {page===6&&<>
  <p>{offline?"Acervo oficial indisponível. Seu acervo pessoal continua acessível.":!official?"Conectando…":official.admin?"Publicação de textos para todas as contas. Revise antes de confirmar.":"Somente administradores autorizados pelo servidor podem publicar."}</p>
  {official?.admin&&<><ManageCoordinators/>
   {a.items.map(x=><button className={btn+" block"} key={x.id} disabled={busy||!!x.media.length||!x.title.trim()} onClick={()=>publish(x)}>Publicar {x.title}{x.media.length?" · remova os anexos":!x.title.trim()?" · informe um título":""}</button>)}
   {official.items.map(x=><button className={btn+" block"} key={x.id} disabled={busy} onClick={()=>publish(x,true)}>Retirar {x.title}</button>)}
  </>}
 </>}
 </div></>
}
