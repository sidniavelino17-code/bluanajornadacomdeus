import { DynamicPlayer } from "./dynamic-player";
import { jokeModes } from "@/lib/biblical-rounds";
import { createContext, useContext, useEffect, useState } from "react";
import { Sparkles, Heart, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { build, groups, sizes, type Card } from "@/lib/dynamic-cards";

function shuffle<T>(items:T[]) {
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function match(title:string,category:string) {
  if(/pegadinha.*b[ií]blic/i.test(title))return 23;
  const tests=[/quiz|trívia|perguntas bíblicas/i,/conhecimento/i,/pegadinha/i,/trava.?língua/i,/mímica|gesto|encen|espelho/i,/prefere|escolha/i,/entrevista|afinidade|conhecer/i,/quem sou|personag|quem é/i,/charada|enigma/i,/verdadeiro|falso/i,/palavra|adivinh|objeto misterioso/i,/frase/i,/versículo|verso bíblico/i,/desafio|gincana/i,/reflexão/i,/debate/i,/cálculo/i];
  const n=tests.findIndex(r=>r.test(title));
  return n>=0?n:/Bíblia/.test(category)?0:/Reflexão|Fé|avivamento/.test(category)?14:/Jogos|Descontração/.test(category)?13:6;
}

export function Support({user,title,category=""}:{user:string;title?:string;category?:string}) {
  const [open,setOpen]=useState(false);
  return <>
    <Button className={title?"w-full rounded-xl":"h-16 w-full rounded-2xl bg-gradient-to-r from-blue-950 to-blue-700 text-white"} variant={title?"secondary":"default"} onClick={()=>setOpen(true)}>
      <Sparkles />{title?"Materiais de apoio":"Assistente de Dinâmicas"}<ChevronRight />
    </Button>
    {open && <Dialog open onOpenChange={setOpen}><DialogContent className="flex max-h-[88dvh] w-[95vw] flex-col gap-3 overflow-hidden rounded-2xl p-4">
      <DialogTitle className="pr-6">Assistente de Dinâmicas</DialogTitle>
      <DialogDescription>{title || "Materiais e ferramentas para o grupo"}</DialogDescription>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        <DynamicPlayer user={user}/>
        <Library user={user} initial={title?match(title,category):-1}/>
      </div>
    </DialogContent></Dialog>}
  </>;
}

type Entry=Card & {group:number};
const InCentral=createContext(false);
export function RelatedCards({user,title,category}:{user:string;title:string;category:string}){
  return <InCentral.Provider value={true}><Library user={user} initial={match(title,category)} embedded/></InCentral.Provider>;
}
function Library({user,initial,embedded=false}:{user:string;initial:number;embedded?:boolean}){
  const key="bluana:cartoes:"+user;
  const [favorites,setFavorites]=useState<Entry[]>(()=>{
    try{const v=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(v)?v:[]}catch{return []}
  });
  const [g,set]=useState(initial);
  const [tools,toggle]=useState(false);
  const [warning,warn]=useState(false);
  function star(c:Entry){
    const updated=favorites.some(f=>f.q===c.q)?favorites.filter(f=>f.q!==c.q):[c,...favorites];
    setFavorites(updated);
    try{localStorage.setItem(key,JSON.stringify(updated));warn(false)}catch{warn(true)}
  }
  return <>
    {!embedded&&<div hidden={!tools} className="space-y-3"><Button variant="outline" onClick={()=>toggle(false)}>‹ Voltar</Button><Tools/></div>}
    <div hidden={tools}>{g===-1?<div className="grid grid-cols-2 gap-2">
    <p className="col-span-2 text-sm font-semibold text-primary">{sizes.reduce((a,b)=>a+b,0).toLocaleString("pt-BR")} cartões • {groups.length} categorias</p>
    {!embedded&&<Button className="col-span-2" onClick={()=>toggle(true)}>Ferramentas do grupo</Button>}
    <Button className="col-span-2" variant="secondary" onClick={()=>set(-3)}>Favoritos · {favorites.length}</Button>
    {groups.map((name,i)=><button key={name} className="min-h-16 rounded-xl border bg-card p-3 text-left text-sm font-semibold hover:border-primary" onClick={()=>set(i)}>{name}<span className="mt-1 block text-xs text-primary">{sizes[i].toLocaleString("pt-BR")} cartões</span></button>)}
  </div>:<div className="space-y-3">
    <Button variant="outline" onClick={()=>set(-1)}>‹ Todos os materiais</Button>
    {warning && <p>Favoritos disponíveis só nesta sessão.</p>}
    {!embedded&&<Button variant="ghost" onClick={()=>toggle(true)}>Placar e ferramentas</Button>}
    <Deck storage={key+":vistos:v2:"+g} group={g} favorites={favorites} star={star}/>
  </div>}</div></>;
}

function Deck({storage,group,favorites,star}:{storage:string;group:number;favorites:Entry[];star:(c:Entry)=>void}){
  const [all]=useState(()=>group<0?favorites:build(group).map(c=>Object.assign(c,{group})));
  const [level,setLevel]=useState(0);
  const [positions]=useState(()=>new Map(all.map((card,index)=>[card,index] as const)));
  const [seen]=useState(()=>{
    try{
      const saved=group<0?[]:JSON.parse(localStorage.getItem(storage)||"[]");
      return new Set<number>(Array.isArray(saved)?saved.filter(v=>Number.isInteger(v)&&v>=0&&v<all.length):[]);
    }catch{return new Set<number>()}
  });
  const [failed,fail]=useState(false);
  const [mode,setMode]=useState(-1);
  const inMode=(c:Entry,m:number)=>m<0||(m===0?!c.generated:c.mode===m);
  const matches=(c:Entry,n:number,m:number)=>
    (!n||c.level===n)&&inMode(c,m);
  function separate(list:Entry[],index:number){
    const recent=new Set(list.slice(Math.max(0,index-12),index).flatMap(c=>c.scenes??[]));
    for(let j=index;j<Math.min(index+32,list.length);j++){
      if(!list[j].scenes?.some(name=>recent.has(name))){
        [list[index],list[j]]=[list[j],list[index]];
        break;
      }
    }
  }
  function remaining(n:number,m=-1){
    const list=shuffle(all.filter((c,index)=>matches(c,n,m)&&!seen.has(index)));
    if(group===23){
      if(m===-1||m>=6){
        const first=list.findIndex(c=>!c.generated);
        if(first>0) [list[0],list[first]]=[list[first],list[0]];
      }
      for(let j=1;j<list.length;j++)separate(list,j);
    }
    return list;
  }
  const [deck,reset]=useState(()=>remaining(0));
  const [i,go]=useState(0);
  const [last,visited]=useState(0);
  function advance(){visited(Math.max(last,i+1));go(i+1)}
  const [options,show]=useState(true);
  const central=useContext(InCentral);
  const [timed,time]=useState(false);
  const [modeCounts]=useState(()=>{
    const counts=Array<number>(10).fill(0);
    if(group===23) for(const c of all) counts[c.generated?(c.mode??0):0]++;
    return counts;
  });
  const item=deck[i];
  useEffect(()=>{
    if(!item||group<0)return;
    const index=positions.get(item);
    if(index===undefined||seen.has(index))return;
    seen.add(index);
    try{localStorage.setItem(storage,JSON.stringify([...seen]))}catch{fail(true)}
  },[item,seen,positions,storage,group,deck]);
  function change(n:number,restart=false,m=mode){
    if(restart)all.forEach((card,index)=>{if(matches(card,n,m))seen.delete(index)});
    setMode(m);setLevel(n);reset(remaining(n,m));go(0);visited(0);
  }
  function draw(){
    if(i<last){go(last);return}
    const copy=deck.slice();
    const pick=i+1+Math.floor(Math.random()*(deck.length-i-1));
    [copy[i+1],copy[pick]]=[copy[pick],copy[i+1]];
    if(group===23)separate(copy,i+1);
    reset(copy);advance();
  }
  return <div className="space-y-3">
    {group===23&&<div className="space-y-1">
      <select value={mode} className="h-11 w-full rounded-xl border bg-card px-2" aria-label="Estilo da pegadinha"
        onChange={e=>change(0,false,+e.target.value)}>
        <option value={-1}>Misturar todos os estilos</option>
        {[0,6,7,8,9,1,2,3,4,5].map(m=><option key={m} value={m}>{jokeModes[m]} · {modeCounts[m]}</option>)}
      </select>
      <p className="text-xs text-muted-foreground">Os desafios combinam pistas que podem reaparecer em outros trios. As falas são fictícias. Confira a passagem ao revelar a resposta.</p>
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>{groups[group]||"Favoritos"} · {item?i+1:0}/{deck.length}</strong>
      <select aria-label="Dificuldade" className="rounded-lg border bg-card p-2" value={level} onChange={e=>change(+e.target.value)}>
        {["Todos","Fácil","Médio","Difícil"].map((s,n)=>(!n||all.some(c=>matches(c,n,mode)))&&<option key={s} value={n}>{s}</option>)}
      </select>
    </div>
    {failed&&<p>Histórico disponível só nesta sessão.</p>}
    {group>=0&&<p className="text-xs text-muted-foreground">Sem repetir até terminar a rodada · {Math.max(0,deck.length-last-1)} por mostrar neste filtro</p>}
    {item?<><div className="flex flex-wrap items-center gap-3 text-sm">
      {!central&&<label><input type="checkbox" checked={timed} onChange={()=>time(!timed)}/> Tempo</label>}
      {!!item.options.length&&<label><input type="checkbox" checked={options} onChange={()=>show(!options)}/> Alternativas</label>}
      <Button variant="outline" size="icon" aria-label="Favoritar" aria-pressed={favorites.some(f=>f.q===item.q)} onClick={()=>star(item)}><Heart fill={favorites.some(f=>f.q===item.q)?"currentColor":"none"}/></Button>
    </div>
    <Face key={item.q} card={item} options={options} timed={timed}/>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={!i} onClick={()=>go(i-1)}>Anterior</Button>
      {i+1<deck.length?<><Button variant="secondary" onClick={draw}>{i<last?"Atual":"Sortear"}</Button><Button onClick={advance}>Próximo</Button></>:<Button onClick={()=>change(level,true)}>Nova rodada</Button>}
    </div></>:all.length?<Button onClick={()=>change(level,true)}>Reiniciar rodada deste filtro</Button>:<p>Marque o coração nos cartões para guardá-los aqui.</p>}
  </div>
}

function Face({card,options,timed}:{card:Entry;options:boolean;timed:boolean}){
  const [answer,reveal]=useState("");
  const [choices]=useState(()=>shuffle(card.options));
  return <div className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
    <p className="text-xs font-semibold text-primary">{groups[card.group]} · {["","Fácil","Médio","Difícil"][card.level]}</p>
    {card.group===23 && card.generated && <p className="text-xs text-muted-foreground">{card.scenes?.length===3?"Desafio com três cenas":"Desafio com duas cenas"} • humor fictício</p>}
    {card.kind && <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{card.kind}</span>}
    <p className={(card.scenes?.length??0)>=2?"whitespace-pre-line text-lg font-semibold leading-snug":"text-xl font-bold"}>{card.q}</p>
    {options&&choices.map(a=><button key={a} className="block w-full rounded-xl border bg-card p-3 text-left" disabled={!!answer} onClick={()=>reveal(a)}>{a}</button>)}
    {card.a&&(answer?<p role="status" className="whitespace-pre-line font-bold">{answer===card.a?"Acertou! ":answer===" "?"Resposta: ":"A resposta correta é "}{card.a}</p>:<Button onClick={()=>reveal(" ")}>Mostrar resposta</Button>)}
    {answer && card.note && <div className="space-y-1 rounded-xl border bg-card p-3 text-sm">
      <strong className="text-primary">{card.ref}</strong>
      <p className="whitespace-pre-line">{card.note}</p>
    </div>}
    {timed&&!answer&&<Timer/>}
  </div>
}

export function Timer({initial=30}:{initial?:number}={}){
  const [limit,set]=useState(initial);
  const [base,save]=useState(0);
  const [start,run]=useState(0);
  const [now,tick]=useState(0);
  const elapsed=base+(start?now-start:0);
  const value=limit?Math.max(0,limit-Math.floor(elapsed/1000)):Math.floor(elapsed/1000);
  useEffect(()=>{
    if(!start||limit&&value===0)return;
    const id=setInterval(()=>tick(Date.now()),250);return ()=>clearInterval(id);
  },[start,limit,value]);
  useEffect(()=>{
    const notify=(detail:number)=>window.dispatchEvent(new CustomEvent("bluana-countdown",{detail}));
    notify(start&&limit?value:-1);
  },[start,limit,value]);
  useEffect(()=>()=>{window.dispatchEvent(new CustomEvent("bluana-countdown",{detail:-1}))},[]);
  function reset(){save(0);run(0)}
  return <div className="flex flex-wrap items-center gap-2">
    <select className="rounded-lg border bg-card p-2" aria-label="Tempo" value={limit} onChange={e=>{reset();set(+e.target.value)}}>
      {Array.from(new Set([0,15,30,60,120,300,initial])).sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n?n+" s":"Cronômetro"}</option>)}
    </select>
    <strong role="timer">{limit&&value===0?"Tempo!":value+" s"}</strong>
    <Button disabled={!!limit&&!value} onClick={()=>{const t=Date.now();if(start){save(base+t-start);run(0)}else{tick(t);run(t)}}}>{start?"Pausar":"Iniciar"}</Button>
    <Button variant="outline" onClick={reset}>Zerar</Button>
  </div>
}

function sound(i:number){
  const ctx=new AudioContext();
  void ctx.resume();
  const end=ctx.currentTime+1.4;
  const notes=[[523,659,784],[240,160],[700,700,700,900],[1000,840,920]][i];
  if(i===3){
    const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const samples=b.getChannelData(0);
    for(let j=0;j<samples.length;j++)samples[j]=(Math.random()-.5)*.15*Math.exp(-(j%(ctx.sampleRate/14))*90/ctx.sampleRate);
    const node=ctx.createBufferSource();node.buffer=b;node.connect(ctx.destination);node.start();
  }else notes.forEach((freq,k)=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+k*.2;
    osc.frequency.value=freq;gain.gain.setValueAtTime(.08,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);
    osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+.19);
  });
  setTimeout(()=>void ctx.close(),(end-ctx.currentTime)*1000);
}

export function Tools({central=false,points=1}:{central?:boolean;points?:number}={}){
  const [names,write]=useState("");
  const [count,set]=useState(2);
  const [output,display]=useState("");
  const [low,min]=useState("1"),[high,max]=useState("100");
  const [scores,score]=useState<number[]>(Array(12).fill(0));
  const [flag,raise]=useState("");
  const ranked=scores.slice(0,count).map((value,i)=>({value,i})).sort((a,b)=>b.value-a.value);
  const leaders=ranked.filter(a=>a.value===ranked[0].value);
  const people=names.split(/[,\n]/).map(n=>n.trim()).filter(Boolean);
  const [rotation,spin]=useState(0);
  const [wheel,setWheel]=useState("");
  function pick(){
    const order=shuffle(people);
    spin(rotation+1080);
    setWheel(order[0]);
    display(order[0]);
  }
  function teams(){
    setWheel("");const pool=shuffle(people);
    display(Array.from({length:count},(_,i)=>"Equipe "+(i+1)+" • "+pool.filter((_,j)=>j%count===i).join(", ")).join("\n"));
  }
  return <div className="space-y-4 pb-4 text-sm">
    {!central&&<Timer/>}
    <textarea className="w-full rounded-xl border bg-card p-3" aria-label="Participantes" placeholder="Um nome por linha ou separado por vírgula" value={names} onChange={e=>{write(e.target.value);display("");setWheel("")}}/>
    <div className="flex flex-wrap items-center gap-2">
      <Button disabled={!people.length} onClick={pick}>
        <span className="transition-transform duration-700" style={{transform:"rotate("+rotation+"deg)"}}>✳</span> Roleta de nomes</Button>
      <select aria-label="Equipes" className="rounded-lg border bg-card p-2" value={count} onChange={e=>{set(+e.target.value);display("")}}>
        {Array.from({length:11},(_,i)=><option key={i} value={i+2}>{i+2} equipes</option>)}
      </select>
      <Button variant="secondary" disabled={people.length<count} onClick={teams}>Dividir equipes</Button>
    </div>
    {wheel&&<div className="relative mx-auto grid size-32 place-items-center">
      <div aria-hidden className="absolute inset-0 rounded-full transition-transform duration-700" style={{background:"repeating-conic-gradient(#1d4ed8 0deg 30deg,#06b6d4 30deg 60deg)",transform:"rotate("+rotation+"deg)"}}/>
      <strong className="z-10 max-w-28 truncate rounded-full bg-card px-3 py-4">{wheel}</strong>
    </div>}
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="Mínimo" className="w-20 rounded-lg border bg-card p-2" type="number" value={low} onChange={e=>min(e.target.value)}/>até
      <input aria-label="Máximo" className="w-20 rounded-lg border bg-card p-2" type="number" value={high} onChange={e=>max(e.target.value)}/>
      <Button disabled={!low||!high||!Number.isSafeInteger(+low)||!Number.isSafeInteger(+high)||+high<+low} onClick={()=>{setWheel("");display(String(+low+Math.floor(Math.random()*(+high-Number(low)+1))))}}>Número</Button>
      <Button variant="secondary" onClick={()=>{setWheel("");display(String.fromCharCode(65+Math.floor(Math.random()*26)))}}>Letra</Button>
    </div>
    {output&&<p role="status" className="whitespace-pre-line break-words rounded-xl bg-primary/10 p-4 text-lg font-bold">{output}</p>}
    <h3 className="font-bold">Placar</h3>
    {scores.slice(0,count).map((n,i)=><div key={i} className="flex items-center justify-between gap-2">Equipe {i+1}
      <Button aria-label={"Diminuir equipe "+(i+1)} variant="outline" disabled={!n} onClick={()=>score(scores.map((v,j)=>j===i?Math.max(0,v-points):v))}>−</Button>
      <strong className="text-xl">{n}</strong>
      <Button aria-label={"Aumentar equipe "+(i+1)} onClick={()=>score(scores.map((v,j)=>j===i?v+points:v))}>+</Button>
    </div>)}
    <section className="space-y-2 rounded-xl border p-3">
      <h4 className="font-bold">Classificação</h4>
      {ranked.map(({value,i})=><p key={i}>{ranked.findIndex(r=>r.value===value)+1}º · Equipe {i+1} · {value} pts</p>)}
      {leaders.length>1&&ranked[0].value>0&&<>
        <p>Desempate · Faça uma rodada extra e marque quem venceu.</p>
        <div className="flex flex-wrap gap-2">{leaders.map(({i})=><Button key={i} onClick={()=>score(old=>old.map((v,j)=>j===i?v+1:v))}>Equipe {i+1} +1</Button>)}</div>
      </>}
    </section>
    <Button variant="outline" onClick={()=>score(scores.map(()=>0))}>Zerar placar</Button>
    <div className="grid grid-cols-2 gap-2">{["Verdadeiro","Falso"].map(v=><Button key={v} onClick={()=>raise(flag===v?"":v)}>{v}</Button>)}</div>
    {flag&&<button className={"w-full rounded-xl py-12 text-3xl font-bold text-white "+(flag==="Falso"?"bg-red-700":"bg-green-700")} onClick={()=>raise("")}>{flag}</button>}
    {!central&&<><h3 className="font-bold">Efeitos sonoros</h3>
    <div className="grid grid-cols-2 gap-2">{["Acerto","Erro","Fim do tempo","Aplausos"].map((v,i)=><Button variant="secondary" key={v} onClick={()=>sound(i)}>{v}</Button>)}</div></>}
  </div>;
}

