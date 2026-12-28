import {Director,useMeeting} from "@/components/director";
import expansion from "@/data/dinamicas/reserva-expansao.json";
import extraKits from "@/data/dinamicas/reserva-bluana.json";
import reserveData from "@/data/dinamicas/reserva.json";
import {Studio} from "@/components/studio-ui";
import {useStudio} from "@/components/studio-store";
import {fresh,type Item as StudioItem} from "@/lib/studio";
import eventos from "@/data/dinamicas/eventos.json";
import competicoes from "@/data/dinamicas/competicoes.json";
import datas from "@/data/dinamicas/datas.json";
import retiros from "@/data/dinamicas/retiros.json";
import reflexoes from "@/data/dinamicas/reflexoes.json";
import roteiros from "@/data/dinamicas/roteiros.json";
import { DynamicPlayer } from "@/components/dynamic-player";
import { Support, RelatedCards, Timer, Tools } from "@/components/dynamic-support";
import group0 from "@/data/dinamicas/biblia.json";
import group1 from "@/data/dinamicas/comunhao.json";
import group2 from "@/data/dinamicas/conversas.json";
import group3 from "@/data/dinamicas/descontracao.json";
import group4 from "@/data/dinamicas/fe.json";
import group5 from "@/data/dinamicas/integracao.json";
import previousGames from "@/data/dinamicas/jogos.json";
import { gameSheets as group6, attachGameKits, selectKit, copyKit, type ReserveKit } from "@/lib/jogos-pdf";
import group7 from "@/data/dinamicas/avivamento.json";
import group8 from "@/data/dinamicas/grupos.json";
import group9 from "@/data/dinamicas/quebra-gelo.json";
import group10 from "@/data/dinamicas/reflexao.json";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft, BookOpen, Check,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/dinamicas")({
  head: () => pageHead("Dinâmicas e brincadeiras", "Escolha uma dinâmica e acompanhe cada passo com o cronômetro."),
  component: DynamicsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const categories = [
  { id: "Quebra-gelo", description: "Comece o encontro de um jeito leve.", emoji: "🧊" },
  { id: "Integração", description: "Aproxime pessoas e fortaleça o grupo.", emoji: "🤝" },
  { id: "Descontração", description: "Momentos leves e divertidos.", emoji: "😄" },
  { id: "Reflexão", description: "Atividades que levam a pensar.", emoji: "💭" },
  { id: "Jogos e desafios", description: "45 dinâmicas com material reserva e variações.", emoji: "🏆" },
  { id: "Comunhão", description: "Fortaleça amizade e cuidado mútuo.", emoji: "❤️" },
  { id: "Fé e propósito", description: "Atividades ligadas à caminhada cristã.", emoji: "🙏" },
  { id: "Com a Bíblia", description: "Aprendizado e conhecimento bíblico.", emoji: "📖" },
  { id: "Conversas e conexões", description: "Perguntas para boas conversas.", emoji: "💬" },
  { id: "Momentos de avivamento", description: "Fé, oração e renovação espiritual.", emoji: "🔥" },
  { id: "Pequenos grupos e células", description: "Ideias para grupos menores.", emoji: "👥" },
  { id: "Eventos especiais", description: "Encontros, celebrações e datas especiais.", emoji: "🎉" },
] as const;

type CategoryId = (typeof categories)[number]["id"];
const catalog: Partial<Record<CategoryId, typeof group0>> = {
  "Com a Bíblia": group0,
  "Comunhão": group1,
  "Conversas e conexões": group2,
  "Descontração": group3,
  "Fé e propósito": group4,
  "Integração": group5,
  "Jogos e desafios": group6,
  "Momentos de avivamento": group7,
  "Pequenos grupos e células": group8,
  "Quebra-gelo": group9,
  "Reflexão": group10,
  "Eventos especiais": eventos,
};

const examples = [
  "Diga seu nome e faça um gesto. O grupo repete os dois antes de passar a vez.",
  "Dê três pistas sobre você, como música, praia e leitura. Convide alguém a escolher uma para perguntar mais.",
  "Pergunte ‘Praia ou campo?’ e depois ‘Cantar ou tocar?’. Cada pessoa escolhe e explica uma resposta.",
  "Esconda uma chave em uma sacola. Dê pistas sobre o uso e o formato até alguém adivinhar.",
  "Se pudesse falar todos os idiomas por um dia, quem você ajudaria? Cada um inventa seu poder e uma boa ação.",
  "Escolham um canto para música, outro para esportes e outro para leitura. Em cada canto, descubram mais um gosto em comum.",
  "Pergunte ‘Quem já plantou uma árvore?’ ou ‘Quem já tocou em público?’. Quem quiser levanta a mão e conta como foi.",
  "Uma pessoa representa surpresa ou alegria com o rosto. As demais tentam identificar o emoji.",
  "Imite um hobby sem falar, como fotografar ou cozinhar. Quem acertar sugere o próximo.",
  "Conte em três frases algo que gostava de fazer, algo que faz hoje e algo que quer aprender.",
  "Uma equipe reproduz o som da chuva usando as mãos. A outra adivinha e cria um som novo.",
  "Indique dois lados da sala para manhã e noite. Cada um aponta ou caminha até sua preferência.",
  "Comece com ‘Quando abri a mochila…’ e invente um final em 20 segundos.",
  "Escolha um objeto, como uma bússola, e explique em uma frase o que ele representa para você.",
  "Em dupla, um faz movimentos lentos com as mãos e o outro imita como um espelho. Troquem após 30 segundos.",
  "Segure um cartão com um animal acima da testa sem olhar. Faça perguntas de sim ou não até descobrir qual é.",
  "Bata duas palmas e diga seu nome no ritmo. O grupo repete e passa a vez.",
  "Ordenem três coisas para levar a uma ilha, como lanterna, livro e violão. Defendam a ordem em equipe.",
  "Comece com ‘Ontem’. Cada pessoa acrescenta só uma palavra até a história ter um final.",
  "Diga ‘Troca de lugar quem gosta de cantar’. Quem se identificar muda de assento caminhando.",
  "Anote seu primeiro nome, um interesse e algo que deseja aprender. Apresente o cartão a uma dupla.",
  "Uma pessoa inicia um gesto discreto e o grupo acompanha. Um voluntário tenta identificar quem iniciou.",
  "Cada pessoa repete os nomes anteriores e acrescenta o seu. Permita que o grupo ajude.",
  "Em duplas, cada pessoa tem 30 segundos para contar qual talento gostaria de desenvolver e por quê.",
  "Pergunte ‘Se sua semana fosse uma música, qual seria?’ e convide o grupo a inventar a próxima pergunta.",
];

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}


const activities = categories.flatMap(({ id }) =>
  (catalog[id] ?? []).map((item, i) => ({
    ...item, category: id, key: id + ":" + i,
    example: id === "Quebra-gelo" ? examples[i - 20] : undefined,
  }))
);
type Activity = (typeof activities)[number] & {custom?:StudioItem};
function personal(x:StudioItem,base?:Activity):Activity{
  const steps=x.body.split("\n").filter(t=>t.trim());
  return {title:x.title,steps:steps.length?steps:[x.goal||x.title],goal:x.goal,people:x.people||"Qualquer quantidade",time:x.time||"Livre",materials:x.materials||"Não informado",tip:x.tip,free:x.free,category:base?.category??"Integração",key:base?.key??"studio:"+x.id,example:base?.example,custom:x};
}
function editable(x:Activity):StudioItem{
 return x.custom??{...fresh(),id:"base:"+x.key,title:x.title,body:x.steps.join("\n"),goal:x.goal,people:x.people,time:x.time,materials:x.materials,tip:x.tip,free:x.free,folder:x.category};
}

const quick: Array<[CategoryId,string,string,string,string,string]> = [
  ["Jogos e desafios","Palma proibida","Animar com atenção e ritmo.","Combine que uma palma significa braços para cima e duas significam braços cruzados.","Alterne os sinais por um minuto. Quem copiar as palmas vira o próximo líder.","Termine com três palmas. Como ninguém combinou esse sinal, o desafio é ficar parado!"],
  ["Integração","Conexão em três palavras","Integrar pessoas que ainda não se conhecem.","Formem duplas ou trios com alguém com quem conversaram pouco.","Cada um diz o nome e três coisas de que gosta. Descubram uma afinidade.","Peça que cada dupla ou trio mostre com um gesto o que tem em comum."],
  ["Com a Bíblia","Quem sou eu em três pistas","Ensinar a reconhecer personagens bíblicos.","Convide o grupo a adivinhar um personagem depois de cada pista.","Diga uma pista por vez. Eu era pastor de ovelhas. Toquei harpa. Enfrentei Golias.","Revele Davi e convide alguém a explicar o que aprendeu sobre coragem em 1 Samuel 17."],
  ["Descontração","Dublagem relâmpago","Descontrair com situações engraçadas.","Em duplas ou trios, uma pessoa faz a mímica de abrir um presente misterioso.","Outra inventa em voz alta uma reação inesperada. A terceira, se houver, faz os efeitos sonoros.","Troquem as funções. Agora o presente é uma caixa vazia que começa a espirrar."],
  ["Reflexão","Um gesto para hoje","Refletir sobre pequenos gestos de cuidado.","Convide cada pessoa a pensar em alguém que poderia receber uma palavra de incentivo.","Reserve meio minuto em silêncio para cada um escolher uma ação possível ainda hoje.","Quem quiser pode compartilhar só o gesto, sem dizer o nome da pessoa."]
];
for(const [category,title,goal,a,b,c] of quick){
  activities.push({category,title,goal,key:"express:"+category,people:"2 ou mais",time:"2 minutos",
    materials:"Nenhum",steps:[a,b,c],tip:"Reserve cerca de 40 segundos por passo.",free:"",example:undefined});
}

const goals=["Todos","Animar","Integrar","Ensinar","Descontrair","Refletir"];
const places=["Qualquer","Igreja","Sala","Rua","Espaço aberto"];
const themes=[/.*/,/jogos|animar|energia|agilidade/,/integra|comunhao|conexoes|quebra-gelo|pequenos grupos/,/biblia|ensinar|aprend|conhecimento/,/descontr|quebra-gelo|divert/,/reflex|fe e proposito|avivamento|refletir/];
function fitsGroup(label:string,n:number){
  const p=normalizeSearch(label);
  const nums=p.match(/\d+/g)?.map(Number)??[];
  if(n<(nums[0]??(/dupla|pares/.test(p)?2:1)))return false;
  if(/^\d+ a \d+/.test(p)&&!p.includes(" por ")&&n>nums[1])return false;
  if(/por grupo|por fila|^grupos de/.test(p)&&Math.ceil(n/nums[1])>Math.floor(n/nums[0]))return false;
  if(/duas equipes de 4$/.test(p)&&n!==8)return false;
  if(/em trios/.test(p)&&n%3)return false;
  if(/duplas|em pares|numero par/.test(p)&&!/ou trios|preferencialmente/.test(p)&&n%2)return false;
  return true;
}
function suitability(a:Activity,n:number,minutes:number,material:number,goal:number,place:number){
  const time=Number(a.time.match(/\d+/)?.[0]);
  if(!Number.isFinite(time)||time>minutes||!fitsGroup(a.people,n))return false;
  const empty=/^nenhum|sem objetos/i.test(a.materials);
  if(material&&empty!==(material===1))return false;
  if(/mínimo de 6 por equipe/i.test(a.people)&&n<12)return false;
  if((place===1||place===2)&&/área aberta/i.test(a.people))return false;
  if(!themes[goal].test(normalizeSearch(a.category+" "+a.goal)))return false;
  const text=normalizeSearch([a.materials,...a.steps].join(" "));
  if((place===1||place===2)&&/corrida|corram|correr|quadra|ao ar livre|campo aberto|espaco amplo|pular/.test(text))return false;
  if(place===1&&/gritar|gritem|barulho/.test(text))return false;
  if(place>=3&&/projetor|parede|tomada|quadro|sala escura|apagar as luzes|mesa|cadeira/.test(text))return false;
  if(place===3&&/corrida|corram|correr|olhos vendados/.test(text))return false;
  return true;
}

function Improviso({activities,done,start,recent}:{recent:string[];activities:Activity[];done:string[];start:(a:Activity)=>void}){
  const [number,people]=useState("10");
  const [minutes,duration]=useState(10);
  const [material,materials]=useState(0);
  const [goal,objective]=useState(0);
  const [place,location]=useState(0);
  const [offset,page]=useState(0);
  const [age,ages]=useState(0);
  function matchAge(a:Activity){
    if(!age)return true;
    const text=normalizeSearch([a.materials,...a.steps].join(" "));
    if(/vendad|olhos cobertos|no colo|amarr.*puls|chama acesa|fogo real|vela acesa|quebrar.*vaso/.test(text))return false;
    if(age===1)return a.steps.length<=5 && !/intim|segredo pessoal|medo profundo|trauma|conflito familiar/.test(text) && +(a.time.match(/\d+/)?.[0]??60)<=15;
    return age!==3||!/corrida|correr|pular|eliminad/.test(text);
  }
  const valid=Number.isSafeInteger(+number)&&+number>0;
  const hits=valid?activities.filter(a=>matchAge(a)&&suitability(a,+number,minutes,material,goal,place))
    .sort((a,b)=>Number(recent.includes(a.key))-Number(recent.includes(b.key))||Number(done.includes(a.key))-Number(done.includes(b.key))||
      Math.abs(minutes-parseInt(a.time.replace(/^\D+/,"")))-Math.abs(minutes-parseInt(b.time.replace(/^\D+/,"")))):[];
  const field="block mt-1 w-full min-w-0 rounded-xl border bg-background p-2 text-base";
  function choice(label:string,options:string[],value:number,set:(i:number)=>void){
    return <label className="min-w-0">{label}<select className={field} value={value} onChange={e=>{set(+e.target.value);page(0)}}>
      {options.map((x,i)=><option key={x} value={i}>{x}</option>)}
    </select></label>
  }
  return <details className="rounded-2xl border border-primary/40 bg-card p-4 text-sm">
    <summary className="cursor-pointer font-bold text-primary">Modo Improviso · Preciso de uma brincadeira agora</summary>
    <div className="mt-4 grid grid-cols-2 gap-3">
      <label>Participantes<input className={field} type="number" min="1" inputMode="numeric" value={number} onChange={e=>{people(e.target.value);page(0)}}/></label>
      {choice("Tempo disponível",[2,5,10,15,20,30,45,60].map(t=>t+" min"),[2,5,10,15,20,30,45,60].indexOf(minutes),i=>duration([2,5,10,15,20,30,45,60][i]))}
      {choice("Faixa etária",["Todas","Até 12 anos","13 a 17 anos","Grupo misto"],age,ages)}
      {choice("Materiais",["Qualquer","Sem objetos","Com objetos"],material,materials)}
      {choice("Objetivo",goals,goal,objective)}
      {choice("Ambiente",places,place,location)}
      <Button className="self-end" variant="outline" onClick={()=>{people("10");duration(10);materials(0);objective(0);location(0);ages(0);page(0)}}>Redefinir</Button>
    </div>
    <p className="my-3 text-xs text-muted-foreground">Priorizamos novidades e evitamos as últimas 12 conclusões. Idade e ambiente são estimativas pelas instruções. Confira a adequação ao grupo.{place===3?" Use apenas uma área reservada, sem trânsito.":""}</p>
    <p role="status">{!valid?"Informe um número inteiro de participantes.":hits.length?hits.length+" opções":"Nenhuma opção. Experimente mais tempo ou outro objetivo."}</p>
    {hits.slice(offset,offset+3).map(a=><article key={a.key} className="mt-3 space-y-2 border-t pt-3">
      <strong>{a.title}{done.includes(a.key)?" · Já realizada":""}</strong>
      <p>{a.time} · {a.people}</p><p>{a.goal}</p><p>Materiais — {a.materials}</p>
      <Button className="w-full" onClick={()=>start(a)}>Iniciar brincadeira</Button>
    </article>)}
    {hits.length>3&&<Button variant="secondary" className="mt-3 w-full" onClick={()=>page(offset+3>=hits.length?0:offset+3)}>{offset+3>=hits.length?"Voltar às primeiras":"Outras sugestões"}</Button>}
  </details>
}

function clock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

const kits: Record<string, ReserveKit> = {...expansion.kits, ...extraKits, ...reserveData};
for (const [key, rounds] of Object.entries(expansion.rounds)) {
  const base = kits[key];
  if (base) kits[key] = {...base, items:[...base.items, ...rounds]};
}
attachGameKits(kits);
function kitFor(item:{key:string; title:string}) {
  return selectKit(kits, item);
}
type Preparation = { checked:number[]; change:(next:number[])=>void };
function ReservePanel({item, preparation}:{item:Activity; preparation:Preparation}) {
  const kit=kitFor(item);
  if(!kit) return null;
  if (!kit.extra) return <KitPanel kit={kit} preparation={preparation}/>;
  const index = Number(item.key.split(":")[1]);
  const alternate = previousGames[index];
  const split = kit.items.length;
  const primary = preparation.checked.filter(i=>i<split);
  const secondary = preparation.checked.filter(i=>i>=split).map(i=>i-split);
  return <>
    <KitPanel kit={kit} label="Material reserva · PDF" preparation={{
      checked:primary, change:next=>preparation.change([...next,...secondary.map(i=>i+split)])
    }}/>
    <KitPanel kit={kit.extra} label="Variação BluAna" preparation={{
      checked:secondary, change:next=>preparation.change([...primary,...next.map(i=>i+split)])
    }}>
      {alternate && ![5,8,12,15,17,42].includes(index+1) &&
        <details className="rounded-xl bg-card p-3">
          <summary className="cursor-pointer font-semibold">Instruções da variação</summary>
          <p>{alternate.goal}</p>
          <p>{alternate.people} · {alternate.time}</p>
          <p>{alternate.materials}</p>
          {alternate.steps.map((step,i)=><p key={i}>{step}</p>)}
          <p>{alternate.tip}</p>
          {alternate.free && <p>{alternate.free}</p>}
        </details>}
    </KitPanel>
  </>;
}
function KitPanel({kit,preparation,label="Material reserva",children}:{
  kit:ReserveKit; preparation:Preparation; label?:string; children?:React.ReactNode;
}) {
  const [feedback,notify]=useState("");
  const [open,expand]=useState(false);
  const {checked,change}=preparation;
  const {prep,items}=kit;
  const hasAnswers=items.some(line=>line.includes(" → "));
  async function copy(questionsOnly=false) {
    try {
      await navigator.clipboard.writeText(copyKit(kit, questionsOnly));
      notify(questionsOnly?"Pistas copiadas sem respostas.":"Material copiado.");
    } catch { notify("Selecione o texto abaixo para copiar manualmente."); }
  }
  return <details className="min-w-0 rounded-2xl border border-primary/40 bg-primary/5 p-3 [overflow-wrap:anywhere]"
    onToggle={event=>expand(event.currentTarget.open)}>
    <summary className="cursor-pointer font-bold text-primary">
      {label} · {checked.length}/{items.length}
      <span className="mt-1 block text-sm font-normal text-foreground">{kit.kit}</span>
    </summary>
    {open && <div className="mt-3 space-y-3">
      {children}
      <p><strong>Preparo</strong><br/>{prep}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={()=>copy()}>{hasAnswers?"Copiar com respostas":"Copiar material"}</Button>
        {hasAnswers && <Button type="button" size="sm" variant="outline" onClick={()=>copy(true)}>Copiar sem respostas</Button>}
        <Button type="button" size="sm" variant="outline" disabled={!checked.length} onClick={()=>change([])}>Desmarcar tudo</Button>
      </div>
      <p role="status" className="text-xs text-muted-foreground">{feedback || "Marque os itens conforme preparar ou usar."}</p>
      <ul className="divide-y divide-border">
        {items.map((line,i)=><li key={i}>
          <label className="flex min-h-11 cursor-pointer gap-3 py-3">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" checked={checked.includes(i)}
              onChange={e=>change(e.target.checked ? [...checked,i] : checked.filter(n=>n!==i))}/>
            <span className="min-w-0">{line.split(" → ")[0]}</span>
          </label>
          {line.includes(" → ") && <details className="mb-3 ml-8">
            <summary className="cursor-pointer py-2 font-semibold text-primary">Ver resposta</summary>
            <p className="rounded-lg bg-card p-3">{line.split(" → ")[1]}</p>
          </details>}
        </li>)}
      </ul>
    </div>}
  </details>;
}

function Guide({ item, finish, user, preparation }: { preparation:Preparation; user:string; item: Activity; finish: () => void }) {
  const {a:{look},all}=useStudio();
  const attachments=all.filter(x=>item.custom?.pack&&x.pack===item.custom.pack&&x.id!==item.custom.id);
  const stage=useRef<HTMLDivElement>(null);
  const [round,advance]=useState(1);
  const [cards,showCards]=useState(false);
  const [step, setStep] = useState(0);
  useEffect(()=>{if(step>0)stage.current?.scrollIntoView({block:"nearest"})},[step]);
  const [elapsed, setElapsed] = useState(0);
  const [start, setStart] = useState<number | null>(() => performance.now());
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (start === null) return;
    const timer = window.setInterval(() => setNow(performance.now()), 500);
    return () => window.clearInterval(timer);
  }, [start]);
  function toggle() {
    const time = performance.now();
    if (start === null) {
      setNow(time);
      setStart(time);
    } else {
      setElapsed(elapsed + time - start);
      setStart(null);
    }
  }
  return <>
    <div className="flex items-center justify-between rounded-2xl bg-primary/10 p-3">
      <span role="timer" aria-label="Tempo decorrido" className="text-3xl font-bold tabular-nums text-primary">
        {clock(elapsed + (start === null ? 0 : now - start))}
      </span>
      <Button variant="outline" onClick={toggle}>{start === null ? "Retomar" : "Pausar"}</Button>
    </div>
    <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain text-sm">
      {!look.tools.includes("Player")&&<DynamicPlayer user={user}/>}
      {item.custom?.media.map((src,i)=><div key={i}>{src.startsWith("data:audio")?<audio controls preload="none" className="w-full" src={src}/>:src.startsWith("data:video")?<video controls className="w-full" src={src}/>:<img src={src} alt={item.title}/>}</div>)}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong aria-live="polite">Rodada {round}</strong>
        <Button variant="secondary" onClick={()=>{advance(r=>r+1);setStep(0)}}>Próxima rodada</Button>
      </div>
      <details hidden={look.tools.includes("Contagem")} className="rounded-xl border bg-card p-3">
        <summary className="cursor-pointer font-bold">Contagem regressiva</summary>
        <div className="mt-3"><Timer key={round} initial={item.custom?.seconds}/></div>
      </details>
      <details hidden={look.tools.includes("Placar")} className="rounded-xl border bg-card p-3">
        <summary className="cursor-pointer font-bold">Placar, equipes e sorteios</summary>
        <div className="mt-3"><Tools central points={item.custom?.points}/></div>
      </details>
      <p><strong>Materiais</strong><br />{item.materials}</p>
      <ReservePanel item={item} preparation={preparation}/>
      <div ref={stage} aria-live="polite" className="space-y-2 rounded-2xl border border-primary/30 bg-card p-4">
        <p className="font-bold text-primary">Passo {step + 1} de {item.steps.length}</p>
        <p className="text-lg leading-relaxed">{item.steps[step].replace(/^\d+\.\s*/, "")}</p>
      </div>
      <details hidden={look.tools.includes("Materiais")} className="rounded-xl border p-3" onToggle={e=>{if(e.currentTarget.open)showCards(true)}}>
        <summary className="cursor-pointer font-bold text-primary">Materiais do assistente</summary>
        {attachments.map(x=><details key={x.id} className="my-2 rounded-xl border p-2"><summary>{x.title}</summary><p className="whitespace-pre-wrap">{x.body}</p>{x.answer&&<details><summary>Resposta</summary>{x.answer}</details>}{x.media.filter(src=>src.startsWith("data:audio")).map((src,i)=><audio key={i} controls preload="none" className="w-full" src={src}/>)}</details>)}
        {cards&&<div className="mt-3"><RelatedCards user={user} title={item.title} category={item.category}/></div>}
      </details>
      {item.example && <p><strong>Exemplo do BluAna</strong><br />{item.example}</p>}
      <p><strong className="text-primary">Dica para o líder</strong><br />{item.tip}</p>
    </div>
    <div className="grid grid-cols-2 gap-2">
      <Button className="min-h-12" variant="outline" disabled={!step} onClick={() => setStep(step - 1)}>Anterior</Button>
      {step + 1 < item.steps.length
        ? <Button className="min-h-12" onClick={() => setStep(step + 1)}>Próximo</Button>
        : <Button className="min-h-12" onClick={finish}><Check />Concluir</Button>}
    </div>
  </>;
}

const collections=[
  {id:"competicoes",label:"Competições Bíblicas para Jovens",items:competicoes},
  {id:"datas",label:"Dinâmicas de Datas Especiais para Jovens",items:datas},
  {id:"retiros",label:"Dinâmicas de Retiros e Acampamentos para Jovens",items:retiros},
  {id:"reflexoes",label:"Reflexões para Jovens",items:reflexoes},
  {id:"roteiros",label:"Roteiros para Encontros de Jovens",items:roteiros}
];

function Original({id}:{id:string}){
  return <a className="inline-flex min-h-11 items-center rounded-xl border border-primary/40 px-4 text-sm font-semibold text-primary" href={"/materiais/"+id+".pdf"} target="_blank" rel="noopener noreferrer">Abrir PDF original ↗</a>
}

function Collections(){
  const {all}=useStudio();
  const overrides=new Map(all.map(x=>[x.id,x] as const));
  const [selected,select]=useState("");
  const [search,find]=useState("");
  const term=normalizeSearch(search.trim());
  return <section aria-label="Materiais complementares" className="mt-6 space-y-3 border-t pt-5">
    <h2 className="text-xl font-bold">Materiais complementares</h2>
    <p className="text-sm text-muted-foreground">Escolha uma coleção para ler aqui ou abrir o PDF.</p>
    {collections.map(({id,label,items})=>{
      const open=id===selected;
      const reflection=id==="reflexoes";
      return <article key={id} className="rounded-2xl border bg-card">
        <button aria-expanded={open} className="flex min-h-16 w-full items-center gap-3 p-4 text-left" onClick={()=>{select(open?"":id);find("")}}>
          <BookOpen className="size-5 shrink-0 text-primary"/>
          <span className="flex-1 font-semibold">{label}<span className="block text-xs text-muted-foreground">{items.length} itens</span></span>
          <span aria-hidden className="text-xl text-primary">{open?"−":"+"}</span>
        </button>
        {open&&<div className="space-y-3 border-t p-3">
          <Original id={id}/>
          <Input aria-label={"Buscar em "+label} placeholder="Buscar nesta coleção" value={search} onChange={e=>find(e.target.value)}/>
          <div className="space-y-2 text-sm">
            {items.map((original,i)=>{const v=overrides.get("base:extra:"+id+":"+i);return v?{...v,steps:v.body.split("\n")}:original}).map((item,i)=>term&&!normalizeSearch([item.title,item.goal,item.materials,...item.steps,item.tip].join(" ")).includes(term)?null:
              <details key={i} className="rounded-xl border bg-background open:border-primary/60">
                <summary className="cursor-pointer p-3 font-bold marker:text-primary">{i+1}. {item.title}</summary>
                <div className="space-y-3 px-3 pb-4 leading-relaxed">
                  <Studio label="Editar no Estúdio" source={overrides.get("base:extra:"+id+":"+i)??{
                    ...fresh(id==="roteiros"?"Roteiro":reflection?"Mensagem":"Material"),id:"base:extra:"+id+":"+i,folder:label,
                    title:item.title,body:item.steps.join("\n"),goal:item.goal,tip:item.tip,materials:item.materials,free:item.free,people:item.people,time:item.time
                  }}/>
                  <p className="text-primary">{[item.people,item.time].filter(Boolean).join(" · ")}</p>
                  <p><strong>{reflection?"Versículo base":"Objetivo"}</strong><br/>{item.goal}</p>
                  <p><strong>Materiais</strong><br/>{item.materials}</p>
                  {item.free&&<p><strong>Opção sem custo</strong><br/>{item.free}</p>}
                  <h3 className="font-bold text-primary">{reflection?"Reflexão":id==="roteiros"?"Roteiro do encontro":"Como realizar"}</h3>
                  {item.steps.map((step,j)=><p key={j}>{step}</p>)}
                  <p><strong>{reflection?"Aplicação e oração":"Dica para o líder"}</strong><br/>{item.tip}</p>
                </div>
              </details>)}
            <p className="hidden only:block">Nenhum resultado nesta coleção.</p>
          </div>
        </div>}
      </article>
    })}
  </section>
}

function DynamicsPage() {
  const [prepared,setPrepared]=useState<Record<string,number[]>>({});
  function preparationFor(key:string):Preparation {
    return {checked:prepared[key] ?? [],change:next=>setPrepared(old=>({...old,[key]:next}))};
  }
  const {all}=useStudio();
  const [progress, setProgress] = useState(false);
  const [mine,onlyMine]=useState(false);
  const games=all.filter(x=>x.type==="Brincadeira"&&!x.id.startsWith("base:extra:"));
  const changes=new Map(games.map(x=>[x.id,x] as const));
  const personalGames=games.filter(x=>!x.id.startsWith("base:")).map(x=>personal(x));
  const combined:Activity[]=[...personalGames,...activities.map(x=>{const v=changes.get("base:"+x.key);return v?personal(v,x):x})];
  const { userEmail } = Route.useRouteContext();
  const meeting=useMeeting(userEmail);
  const storage = "bluana:dinamicas:realizadas:" + userEmail;
  const [done, setDone] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) ?? "[]");
      return Array.isArray(saved) ? saved.filter(v => typeof v === "string") : [];
    } catch { return []; }
  });
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Activity | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const term = normalizeSearch(query.trim());
  function inCategory(item: Activity, id: CategoryId) {
    if (item.category !== id || item.key.startsWith("studio:")) return false;
    // Os dois catálogos dos PDFs não incluem os extras do modo rápido.
    return !item.key.startsWith("express:") || (id !== "Integração" && id !== "Descontração");
  }
  const listStart = useRef<HTMLDivElement>(null);
  function showList() {
    requestAnimationFrame(() => listStart.current?.scrollIntoView({ block: "start" }));
  }
  const results = combined.filter(a => (!progress || done.includes(a.key)) && (!mine||a.custom) && (!category || inCategory(a, category)) &&
    (!term || normalizeSearch([a.title, a.materials, a.goal, a.category].join(" ")).includes(term)));
  function finish(item: Activity) {
    meeting.record(item.key);
    const next = [...new Set([...done, item.key])];
    setDone(next);
    setActive(null);
    setConfirmExit(false);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      setMessage(item.title + " concluída!");
    } catch { setMessage("Concluída. O navegador não permitiu salvar neste aparelho."); }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header className="space-y-3 rounded-3xl bg-gradient-to-br from-[#071b45] to-[#030817] p-5 text-white">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-blue-100"><ArrowLeft className="size-4" />Início</Link>
        <h1 className="text-2xl font-black">Dinâmicas e Brincadeiras</h1>
        <p className="text-sm text-cyan-200">{combined.length} atividades · {done.length} realizadas</p>
      </header>
      <Director key={userEmail} user={userEmail} games={activities} getKit={kitFor} meeting={meeting} finish={key=>{const entry=activities.find(a=>a.key===key);if(entry)finish(entry)}}/>
      <Improviso activities={combined} recent={meeting.state.log.slice(0,12).map(x=>x.key)} done={done} start={item=>{setActive(item);setMessage("")}}/>
      <Support user={userEmail} />
      <Input aria-label="Buscar dinâmicas" placeholder="Buscar por nome, objetivo ou material" value={query}
        onChange={e => setQuery(e.target.value)} className="min-h-12 rounded-xl" />
      {message && <p role="status" className="text-sm font-bold text-primary">{message}</p>}
      <div ref={listStart} className="scroll-mt-24" />
      {!progress && !mine && !category && !term ? (<>

        <section className="mx-auto max-w-[480px] rounded-[28px] bg-[radial-gradient(circle_at_0_0,#06307a,transparent_45%),radial-gradient(circle_at_100%_70%,#052a6b,transparent_45%)] bg-[#020b26] px-3 py-5 text-white sm:px-5">
          <header className="mb-[18px] flex flex-wrap items-center justify-between gap-2">
            <h2 className="rounded-sm border-l-[5px] border-[#139cff] pl-2.5 text-[15px] font-bold uppercase">Explore as categorias</h2>
            <span className="text-[13px] text-[#54bdff]">{categories.length} para descobrir</span>
          </header>
          <div className="grid grid-cols-1 gap-[18px]">
            {categories.map(({ id, emoji }) => {
              const items = combined.filter(item => inCategory(item, id));
              const count = items.filter(item => done.includes(item.key)).length;
              return (
                <button type="button" key={id} disabled={!items.length} onClick={() => { setCategory(id); showList(); }}
                  className="flex min-w-0 items-center gap-2 rounded-[26px] border border-[#0e4fae] bg-[#041440] p-3 text-left shadow-[0_0_14px_#0660d055,inset_0_0_18px_#0a3a8a55] hover:border-sky-400 focus-visible:outline-sky-300 min-[400px]:gap-[18px]">
                  <span aria-hidden="true" className="grid size-[clamp(48px,17vw,74px)] shrink-0 place-items-center rounded-[18px] bg-gradient-to-br from-[#0b3c8c] to-[#06163f] text-[clamp(28px,10vw,44px)] shadow-[0_0_12px_#1479ff66]">{emoji}</span>
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <strong className="mb-2 block text-[19px] leading-tight">{id}</strong>
                    <small className="block text-sm text-[#b9c9ee]">{items.length} dinâmicas • <span className="inline-block">{count} {count === 1 ? "concluída" : "concluídas"}</span></small>
                  </span>
                  <span aria-hidden="true" className="text-3xl">›</span>
                </button>
              );
            })}
          </div>
          <p className="p-3.5 text-center text-[13px]">Pequenas atividades. Grandes conexões. ✦</p>
          <nav aria-label="Atalhos das brincadeiras" className="flex justify-around rounded-[30px] border-t border-[#1462d0] bg-[#041440] py-3 text-center text-sm">
            <Link to="/">Início<span aria-hidden="true" className="block text-2xl">🏠</span></Link>
            <button onClick={() => { setProgress(true); showList(); }}>Meu progresso<span aria-hidden="true" className="block text-2xl">📈</span></button>
          </nav>
        </section>
        {games.length>0&&<Button className="w-full" onClick={()=>onlyMine(true)}>Brincadeiras do Estúdio · {games.length}</Button>}
        <Collections/>
        </>
      ) : (
        <section className="space-y-3">
          <Button variant="outline" onClick={() => { setProgress(false);onlyMine(false);setCategory(null); setQuery(""); setMessage(""); }}><ArrowLeft />Categorias</Button>
          <h2 className="font-bold">{progress?"Meu progresso":mine?"Estúdio":category ?? "Resultados"} · {results.length}</h2>
          {category==="Eventos especiais"&&<Original id="eventos"/>}
          {!results.length && <p>{progress && !term ? "Conclua uma dinâmica para vê-la aqui." : "Tente outra palavra ou volte às categorias."}</p>}
          {results.map(item => (
            <details key={item.key} className="rounded-2xl border bg-card open:border-primary/50">
              <summary className="cursor-pointer p-4 font-bold marker:text-primary">
                {item.title} {kitFor(item) && <span className="inline-block rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">Material reserva</span>} {done.includes(item.key) && <span className="text-xs text-primary">✓ Realizada</span>}
                <span className="mt-1 block text-xs font-normal text-muted-foreground">{item.category}{!item.key.startsWith("express:") && kitFor(item) && " · Nº " + (Number(item.key.split(":")[1])+1)} · {item.time} · {item.people}</span>
              </summary>
              <div className="space-y-3 border-t p-4 text-sm leading-relaxed">
                <p><strong>Objetivo</strong><br />{item.goal}</p>
                <p><strong>Materiais</strong><br />{item.materials}</p>
                {item.free && <p><strong>Opção sem custo</strong><br />{item.free}</p>}
                <ReservePanel item={item} preparation={preparationFor(item.key)}/>
                <Button className="min-h-12 w-full" onClick={() => { setActive(item); setMessage(""); }}>Iniciar brincadeira</Button>
                {!item.key.startsWith("studio:") && <Button variant="outline" aria-pressed={meeting.state.stars.includes(item.key)} disabled={!meeting.ready} onClick={()=>meeting.star(item.key)}>{meeting.state.stars.includes(item.key)?"★ Remover dos favoritos":"☆ Favoritar brincadeira"}</Button>}
                <Studio source={editable(item)} label="Editar no Estúdio"/>
                <Support user={userEmail} title={item.title} category={item.category} />
                <h3 className="font-bold text-primary">Como realizar</h3>
                {item.steps.map((step, i) => <p key={i}>{step}</p>)}
                {item.example && <p><strong>Exemplo do BluAna</strong><br />{item.example}</p>}
                <p><strong>Dica para o líder</strong><br />{item.tip}</p>
              </div>
            </details>
          ))}
        </section>
      )}
      <Dialog open={!!active} onOpenChange={open => { if (!open) setConfirmExit(true); }}>
        <DialogContent className="flex max-h-[90dvh] w-[94vw] flex-col overflow-hidden rounded-2xl p-4">
          <DialogHeader className="pr-7 text-left">
            <DialogTitle>{active?.title}</DialogTitle>
            <DialogDescription>Central da Brincadeira · {active?.time} · {active?.people}</DialogDescription>
          </DialogHeader>
          {confirmExit && <div role="alert" className="space-y-2 text-sm">
            <p>Encerrar sem concluir? Você perderá o placar, o tempo e a rodada atual.</p>
            <Button onClick={() => setConfirmExit(false)}>Continuar</Button>
            <Button variant="ghost" onClick={() => { setActive(null); setConfirmExit(false); }}>Encerrar</Button>
          </div>}
          {active && <Guide preparation={preparationFor(active.key)} user={userEmail} item={active} finish={() => finish(active)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}


