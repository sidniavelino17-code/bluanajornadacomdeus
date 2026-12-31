import {useEffect,useMemo,useRef,useState} from "react";
import {Star, X, ChevronUp,ChevronDown, Trash2, Maximize2, Shuffle, ListMusic, Presentation, Heart, Download} from "lucide-react";
import {DynamicPlayer} from "@/components/dynamic-player";
import {Tools,Timer} from "@/components/dynamic-support";
import {moods} from "@/lib/dynamic-audio";
import {families,levels,size,variation,draw,escapeText as esc,type Card} from "@/lib/rounds";

type Activity={key:string;title:string;category:string;time:string;people:string;materials:string;goal:string;steps:string[];tip:string;free?:string};
type Kit={kit:string;prep:string;items:string[]};
type Step={song?:{id:string;title:string};label:string;game?:string;track:number;minutes:number};
type State={stars:string[];used:string[];log:{key:string;at:number}[];plan:Step[];cursor:number};
const empty:State={stars:[],used:[],log:[],plan:[],cursor:0};
const field="w-full min-w-0 min-h-11 rounded-xl border bg-background px-3 py-2 text-base";
const btn="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/30 bg-card px-3 py-2 text-sm font-semibold text-foreground disabled:opacity-45";
const primary=btn+" !bg-blue-600 !text-white";
const row="flex flex-wrap items-center gap-2";
const box="space-y-3 rounded-2xl border bg-card p-3";
const tabs=["Materiais","Variações","Roteiro","Dirigir","Favoritos","Histórico","Offline"];
const simple=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function read(key:string):State {
  try{
    const v=JSON.parse(localStorage.getItem(key)||"null");
    if(v&&["stars","used","log","plan"].every(k=>Array.isArray(v[k])))return {...empty,...v};
  }catch{}
  return empty;
}
function offline(games:Activity[],getKit:(item:Activity)=>Kit|undefined){
  const html=['<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BluAna · Brincadeiras offline</title><style>body{background:#04153a;color:white;font:17px/1.6 system-ui;margin:24px auto;padding:0 16px;max-width:700px;overflow-wrap:anywhere}h2,a,b{color:#80d5ff}summary{cursor:pointer;padding:12px 0;font-weight:bold}details{border-bottom:1px solid #30619a}li{margin-bottom:10px}a{display:inline-block;padding:8px}</style><h1 id="top">BluAna · Brincadeiras</h1><p>Consulta offline · Toque no título para abrir a ficha.</p>'];
  const groups=Array.from(new Set(games.map(x=>x.category)));
  groups.forEach((g,i)=>html.push('<a href="#g'+i+'">'+esc(g)+'</a>'));
  groups.forEach((g,i)=>{
    html.push('<h2 id="g'+i+'">'+esc(g)+'</h2>');
    for(const x of games.filter(y=>y.category===g)){
      const k=getKit(x);
      html.push('<details><summary>'+esc(x.title)+'</summary><p>'+[x.time,x.people,x.goal,x.materials,x.free??"",...x.steps,x.tip].filter(Boolean).map(esc).join('</p><p>')+'</p>');
      if(k)html.push('<b>'+esc(k.kit)+'</b><p>'+esc(k.prep)+'</p><ul>'+k.items.map(line=>{
        const [q,a]=line.split(" → ");
        return '<li>'+esc(q)+(a?'<details><summary>Resposta</summary>'+esc(a)+'</details>':'')+'</li>';
      }).join("")+'</ul>');
      html.push('</details>');
    }
    html.push('<a href="#top">Voltar ao índice</a>');
  });
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([...html,"</html>"],{type:"text/html;charset=utf-8"}));
  link.download="BluAna-Brincadeiras.html";document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
export function useMeeting(user:string){
  const key="bluana:dirigente:1:"+user;
  const [state,set]=useState<State>(empty);
  const [loaded,ready]=useState("");
  const [warning,warn]=useState(false);
  useEffect(()=>{set(read(key));ready(key)},[key]);
  useEffect(()=>{
    if(loaded!==key)return;
    try{localStorage.setItem(key,JSON.stringify(state));warn(false)}catch{warn(true)}
  },[key,loaded,state]);
  function record(id:string){
    set(s=>({...s,log:[{key:id,at:Date.now()},...s.log].slice(0,500)}));
  }
  function star(id:string){
    set(s=>({...s,stars:s.stars.includes(id)?s.stars.filter(x=>x!==id):[...s.stars,id]}));
  }
  return {state,set,warning,record,star,ready:loaded===key};
}
type Meeting=ReturnType<typeof useMeeting>;
export function Director({games,getKit,meeting,user,finish,materials=false}:{materials?:boolean;games:Activity[];getKit:(a:Activity)=>Kit|undefined;meeting:Meeting;user:string;finish:(key:string)=>void}){
  const {state:s,set,star,warning,ready}=meeting;
  const dialog=useRef<HTMLDialogElement>(null);
  const top=useRef<HTMLDivElement>(null);
  const [tab,go]=useState(0),[open,show]=useState(false);
  const [term,search]=useState(""),[cat,filter]=useState("");
  const [card,select]=useState<Card>(),[answer,reveal]=useState(false),[full,present]=useState(false);
  const [family,genre]=useState(0),[level,rank]=useState(0),[limit,more]=useState(15);
  const [label,name]=useState(""),[minutes,duration]=useState(5),[track,music]=useState(-1);
  const [quick,rescue]=useState(""),[notice,say]=useState("");
  const cards=useMemo(()=>games.flatMap(g=>(getKit(g)?.items??[]).map((text,i)=>{
    const [question,answer]=text.split(" → ");
    return {question,answer,id:g.key+"#"+i,title:g.title,group:g.category};
  })),[games,getKit]);
  const variants=useMemo(()=>Array.from({length:size},(_,i)=>variation(family,level,i)),[family,level]);
  const chosen=s.plan[s.cursor];
  const active=games.find(g=>g.key===(quick||chosen?.game));
  const needle=simple(term);
  const source=tab===1?variants:tab===3?cards.filter(c=>active&&c.id.startsWith(active.key+"#")):cards.filter(c=>
    (!cat||cat===c.group)&&(!needle||simple(c.title+" "+c.question).includes(needle)));
  const favorites=useMemo(()=>s.stars.flatMap(id=>{
    if(id.startsWith("v:")){
      const [,f,l,n]=id.split(":").map(Number);
      return [variation(f,l,n)];
    }
    const found=cards.find(c=>c.id===id);
    return found?[found]:[];
  }),[s.stars,cards]);
  const pool=tab===4?favorites:source;
  const seen=new Set(s.used);
  const left=pool.filter(c=>!seen.has(c.id)).length;
  function reset(){select(undefined);reveal(false);more(15);say("")}
  function change(i:number){go(i);reset();top.current?.scrollTo?.(0,0)}
  useEffect(()=>{
    if(materials&&dialog.current&&!dialog.current.open){
      go(0);show(true);dialog.current.showModal();
    }
  },[materials]);
  function enter(i:number){change(i);show(true);dialog.current?.showModal()}
  function view(c:Card){
    select(c);reveal(false);say("");
    set(old=>old.used.includes(c.id)?old:{...old,used:[...old.used,c.id]});
    if(!full)top.current?.scrollTo?.(0,0);
  }
  const [style,adapt]=useState(0);
  const formats=[
    "Leia o cartão e peça um exemplo ao grupo antes de seguir a regra original.",
    "Em duplas, um participante lê e o outro explica como usar este cartão. Depois troquem os papéis.",
    "Duas equipes propõem maneiras de usar o cartão. Cada uma tem um minuto para apresentar sua ideia.",
    "O grupo recebe o cartão e cria uma versão sem objetos. Uma pessoa explica e outra demonstra."
  ];
  function adaptActivity(){
    const c=draw(pool,s.used);
    if(c)view({...c,question:c.question+" — "+formats[style]});
  }
  function next(){const c=draw(pool,s.used);if(c)view(c)}
  function add(step:Step){
    set(old=>({...old,plan:[...old.plan,step]}));say("Adicionado ao roteiro · "+step.label);
  }
  function move(i:number,to:number){
    const plan=[...s.plan];const [part]=plan.splice(i,1);
    if(to>=0)plan.splice(to,0,part);
    set({...s,plan,cursor:Math.max(0,plan.includes(chosen)?plan.indexOf(chosen):Math.min(i,plan.length-1))});
  }
  function start(i:number){set(old=>({...old,cursor:i}));rescue("");change(3)}
  function emergency(){
    const options=games.filter(g=>g.key.startsWith("express:")&&g.key!==quick);
    rescue(options[Math.floor(Math.random()*options.length)].key);if(dialog.current?.open)change(3);else enter(3);
  }
  function favorite(id:string){
    const saved=s.stars.includes(id);
    return <button className={btn} aria-pressed={saved} aria-label={saved?"Remover favorito":"Favoritar"} onClick={()=>star(id)}><Star size={17} fill={saved?"#fbbf24":"none"}/></button>;
  }
  function stage(c:Card){
    return <div className={full?"fixed inset-0 z-50 flex flex-col justify-between gap-6 overflow-auto bg-[#031437] p-6 text-white":box+" border-primary/40"}>
      <div className={row}><b className="mr-auto text-sm">{c.title}</b>{favorite(c.id)}
      <button className={btn} onClick={()=>present(!full)}>{full?<X/>:<Maximize2 size={16}/>}{full?"Voltar":"Apresentar"}</button></div>
      <div aria-live="polite" className={"space-y-4 [overflow-wrap:anywhere] "+(full?"text-center text-[clamp(1.5rem,5vw,3.6rem)] font-bold leading-tight":"text-xl font-semibold")}>
        <p>{c.question}</p>{answer&&<p className="text-cyan-500">{c.answer}</p>}
      </div>
      <div className={row}>{c.answer&&<button className={btn} onClick={()=>reveal(!answer)}>{answer?"Ocultar":"Ver resposta"}</button>}
      <button className={primary} disabled={!left} onClick={next}>Próximo · {left}</button></div>
    </div>;
  }
  const drawBar=<div className={row}>
    <button className={primary} onClick={next} disabled={!left}><Shuffle size={16}/>Sortear · {left} livres</button>
    {!!pool.length&&!left&&<button className={btn} onClick={()=>{
      const ids=new Set(pool.map(x=>x.id));set({...s,used:s.used.filter(id=>!ids.has(id))});reset();
    }}>Recomeçar seleção</button>}
  </div>;
  const gameList=games.filter(g=>tab===4?s.stars.includes(g.key):!needle||simple(g.title+" "+g.category).includes(needle));
  const trackPicker=<select aria-label="Fundo da etapa" className={field} value={track} onChange={e=>music(+e.target.value)}><option value={-1}>Sem fundo planejado</option>{moods.map((m,i)=><option key={i} value={i}>{m}</option>)}</select>;
  return <section className="rounded-2xl border border-blue-500/40 bg-gradient-to-br from-[#062967] to-[#041333] p-4 text-white">
    <div className="mb-3 flex items-center justify-between gap-2"><b>Modo Dirigente</b><button className="rounded-xl bg-cyan-300 px-3 py-2 text-sm font-bold text-blue-950" disabled={!ready} onClick={emergency}>Improvisar agora</button></div>
    <div className="grid grid-cols-2 gap-2">{[["Materiais",0],["Roteiro",2],["Dirigir",3],["Favoritos",4]].map(([title,i],j)=>{
      const Icon=[Shuffle,ListMusic,Presentation,Heart][j];
      return <button key={title} disabled={!ready} className="flex min-h-12 items-center gap-2 rounded-xl bg-white/10 p-2 text-sm" onClick={()=>enter(+i)}><Icon className="size-4 text-cyan-300"/>{title}</button>
    })}</div>
    <div className="mt-3 flex flex-wrap justify-between text-sm text-cyan-200">{[1,5,6].map(i=><button key={i} disabled={!ready} className="min-h-10 px-1" onClick={()=>enter(i)}>{tabs[i]}</button>)}</div>
    {warning&&<p role="alert">O navegador não conseguiu salvar as mudanças neste aparelho.</p>}
    <dialog ref={dialog} aria-label="Modo Dirigente" className="fixed inset-0 m-auto h-dvh max-h-dvh w-screen max-w-3xl overflow-hidden bg-background p-0 text-foreground backdrop:bg-black/70"
      onCancel={e=>{if(full){e.preventDefault();present(false)}}} onClose={()=>{show(false);present(false);rescue("");reset()}}>
      {open&&<div className="flex h-full min-w-0 flex-col">
        <div inert={full} className="flex items-center gap-2 border-b p-3">
          <select className={field} aria-label="Área do dirigente" value={tab} onChange={e=>change(+e.target.value)}>{tabs.map((t,i)=><option key={i} value={i}>{t}</option>)}</select>
          <button className={btn} aria-label="Fechar dirigente" onClick={()=>dialog.current?.close()}><X size={18}/></button>
        </div>
        <div ref={top} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 pb-24 [overflow-wrap:anywhere]">
          {card&&stage(card)}
          <div inert={full} className="space-y-4">
          {warning&&<p role="alert">Sem espaço para salvar. Mudanças apenas nesta sessão.</p>}
          {notice&&<p role="status" className="text-sm font-bold text-primary">{notice}</p>}
          {(tab===0||tab===2)&&<input className={field} aria-label="Buscar" placeholder={tab===0?"Buscar por material ou brincadeira":"Buscar brincadeira para o roteiro"} value={term} onChange={e=>{search(e.target.value);reset()}}/>}
          {tab===0&&<select aria-label="Categoria de materiais" className={field} value={cat} onChange={e=>{filter(e.target.value);reset()}}><option value="">Todas as categorias</option>{Array.from(new Set(games.map(g=>g.category))).map(g=><option key={g}>{g}</option>)}</select>}
          {tab===1&&<>
            <p className="text-sm">7.200 variações geradas por combinação de tema, cenário e regra. Cada seleção tem 225 opções.</p>
            <div className="grid grid-cols-2 gap-2">{[families,levels].map((list,i)=><select key={i} className={field} aria-label={i?"Dificuldade":"Modalidade"} value={i?level:family} onChange={e=>{(i?rank:genre)(+e.target.value);reset()}}>{list.map((t,j)=><option value={j} key={t}>{t}</option>)}</select>)}</div>
          </>}
          {[0,1,4].includes(tab)&&<>
            {drawBar}
            <p className="text-xs text-muted-foreground">O sorteio pula os itens já abertos. Você pode revê-los na lista.</p>
            {pool.slice(0,limit).map(c=><div key={c.id} className="flex items-center gap-2 border-b pb-3">
              <button className="min-w-0 flex-1 text-left" onClick={()=>view(c)}><span className="block text-xs font-bold text-primary">{c.title}{seen.has(c.id)?" · Usado":""}</span>{c.question}</button>{favorite(c.id)}
            </div>)}
            {!pool.length&&<p>Nenhum material nesta seleção.</p>}
          </>}
          {tab===2&&<>
            <div className={box}><b>Meu roteiro · {s.plan.reduce((t,p)=>t+p.minutes,0)} min</b>
            {s.plan.map((p,i)=><div key={i} className="border-t pt-2">
              <button className="w-full py-2 text-left font-medium" onClick={()=>start(i)}>{i+1}. {p.label} · {p.minutes} min {i===s.cursor?"• atual":""}<small className="block text-primary">{p.song?.title||moods[p.track]||"Sem fundo"}</small></button>
              <div className={row}>
                <button className={btn} disabled={!i} aria-label="Subir etapa" onClick={()=>move(i,i-1)}><ChevronUp/></button>
                <button className={btn} disabled={i===s.plan.length-1} aria-label="Descer etapa" onClick={()=>move(i,i+1)}><ChevronDown/></button>
                <button className={btn} aria-label="Excluir etapa" onClick={()=>move(i,-1)}><Trash2 size={16}/></button>
              </div>
            </div>)}
            {!!s.plan.length&&<button className={primary} onClick={()=>start(0)}>Começar do início</button>}
            </div>
            <div className={box}><b>Nova etapa</b>
              <label className="block">Duração em minutos<input className={field} type="number" min="1" max="180" value={minutes||""} onChange={e=>duration(Math.min(180,Math.max(0,Math.floor(+e.target.value))))}/></label>
              {trackPicker}
              <input className={field} value={label} maxLength={160} placeholder="Música, oração, mensagem…" aria-label="Nome da etapa" onChange={e=>name(e.target.value)}/>
              <button className={btn} disabled={!label.trim()||!minutes} onClick={()=>{add({label:label.trim(),minutes,track});name("")}}>Adicionar etapa</button>
              <p className="text-sm">Ou escolha uma brincadeira abaixo. O tempo e o fundo selecionados serão usados.</p>
            </div>
          </>}
          {(tab===2||tab===4)&&<>
            <h3 className="font-bold">Brincadeiras · {gameList.length}</h3>
            {gameList.slice(0,limit).map(g=><article key={g.key} className={box}>
              <b>{g.title}</b><p className="text-sm">{g.category} · {g.time}</p>
              <div className={row}>{favorite(g.key)}<button className={btn} onClick={()=>{rescue(g.key);change(3)}}>Abrir</button>
              <button className={btn} disabled={!minutes} onClick={()=>add({label:g.title,game:g.key,minutes,track})}>+ Roteiro</button></div>
            </article>)}
          </>}
          {([0,1,4].includes(tab)&&pool.length>limit||[2,4].includes(tab)&&gameList.length>limit)&&<button className={btn} onClick={()=>more(limit+20)}>Mostrar mais</button>}
          <div hidden={tab!==3} className="space-y-3">
            <div className={row}><button className={btn} onClick={()=>change(2)}>Editar roteiro</button>
              <button className={btn} onClick={emergency}>Improvisar agora</button>
              {quick&&chosen&&<button className={btn} onClick={()=>start(s.cursor)}>Voltar ao roteiro</button>}
            </div>
            <h2 className="text-xl font-bold">{active?.title||chosen?.label||"Escolha uma brincadeira ou monte um roteiro"}</h2>
            <DynamicPlayer user={user} planned={quick?undefined:chosen?.track} song={quick?undefined:chosen?.song}
              pin={!quick&&chosen?song=>{
                set(old=>({...old,plan:old.plan.map((p,i)=>i===old.cursor?{...p,song}:p)}));
                say("Música vinculada · "+song.title);
              }:undefined}/>
            {!quick&&chosen&&<p className="text-xs text-muted-foreground">Abra Música de fundo para vincular uma faixa da biblioteca à etapa. Toque no título do roteiro para iniciar o som.</p>}
            <Timer key={quick||s.cursor+":"+chosen?.minutes} initial={quick?(quick.startsWith("express:")?120:300):(chosen?.minutes??1)*60}/>
            <details className={box}><summary className="cursor-pointer font-bold">Equipes, sorteio, placar e classificação</summary><Tools central/></details>
            {active&&<div className={box}>
              <p>{active.goal}</p><p>{active.people} · {active.time}</p>
              <p><b>Materiais</b> · {active.materials}</p>
              {getKit(active)&&<><p>{getKit(active)?.prep}</p>{drawBar}
              <div className={row}>
                <select className={field} aria-label="Formato da variação" value={style} onChange={e=>adapt(+e.target.value)}>
                  {["Exemplo em grupo","Duplas","Equipes","Sem objetos"].map((x,i)=><option key={i} value={i}>{x}</option>)}
                </select>
                <button className={btn} disabled={!left} onClick={adaptActivity}>Gerar variação desta brincadeira</button>
              </div>
              <details><summary className="cursor-pointer py-2">Todos os cartões</summary>{source.map(c=><button key={c.id} className="block w-full border-t py-3 text-left" onClick={()=>view(c)}>{c.question}</button>)}</details></>}
              {active.steps.map((x,i)=><p key={i}>{x}</p>)}<p className="text-primary">{active.tip}</p>
            </div>}
            <div className={row}>
              {!quick&&s.cursor>0&&<button className={btn} onClick={()=>start(s.cursor-1)}>Anterior</button>}
              {!quick&&s.cursor+1<s.plan.length&&<button className={btn} onClick={()=>start(s.cursor+1)}>Próxima sem concluir</button>}
              {(active||chosen)&&<button className={primary} onClick={()=>{
                if(active)finish(active.key);
                if(!quick&&s.cursor+1<s.plan.length)start(s.cursor+1);
                else {rescue("");change(2);say("Etapa concluída.")}
              }}>{!quick&&s.cursor+1<s.plan.length?"Concluir e avançar":"Concluir"}</button>}
            </div>
          </div>
          {tab===5&&<>
            <h3 className="font-bold">Últimas atividades · {s.log.length}</h3>
            <p className="text-sm">Até 500 conclusões neste aparelho, a partir desta atualização. Os sorteios também evitam repetir os {s.used.length} cartões abertos.</p>
            {s.log.slice(0,limit).map((r,i)=><p className="border-b pb-2" key={i}>{games.find(g=>g.key===r.key)?.title||"Atividade pessoal"}<small className="block">{new Date(r.at).toLocaleString("pt-BR")}</small></p>)}
            {s.log.length>limit&&<button className={btn} onClick={()=>more(limit+20)}>Ver mais</button>}
          </>}
          {tab===6&&<div className={box}>
            <b>Consulta sem internet</b>
            <p>Baixe as {games.length} fichas originais com instruções e materiais. Abra o HTML em Downloads pelo navegador, mesmo sem sinal. Baixe novamente após alterações.</p>
            <p className="text-sm">A cópia não inclui dados pessoais, músicas, sorteios ou variações geradas.</p>
            <button className={primary} onClick={()=>offline(games,getKit)}><Download size={18}/>Baixar guia offline</button>
          </div>}
          </div>
        </div>
      </div>}
    </dialog>
  </section>;
}
