import eventos from "@/data/dinamicas/eventos.json";
import competicoes from "@/data/dinamicas/competicoes.json";
import datas from "@/data/dinamicas/datas.json";
import retiros from "@/data/dinamicas/retiros.json";
import reflexoes from "@/data/dinamicas/reflexoes.json";
import roteiros from "@/data/dinamicas/roteiros.json";
import group0 from "@/data/dinamicas/biblia.json";
import group1 from "@/data/dinamicas/comunhao.json";
import group2 from "@/data/dinamicas/conversas.json";
import group3 from "@/data/dinamicas/descontracao.json";
import group4 from "@/data/dinamicas/fe.json";
import group5 from "@/data/dinamicas/integracao.json";
import group6 from "@/data/dinamicas/jogos.json";
import group7 from "@/data/dinamicas/avivamento.json";
import group8 from "@/data/dinamicas/grupos.json";
import group9 from "@/data/dinamicas/quebra-gelo.json";
import group10 from "@/data/dinamicas/reflexao.json";
import {keyText,type Item} from "./studio";
const groups=[group0,group1,group2,group3,group4,group5,group6,group7,group8,group9,group10,eventos];
const labels=["Bíblia","Comunhão","Conversas","Descontração","Fé","Integração","Desafios","Avivamento","Células","Quebra-gelo","Reflexão","Eventos"];
const games=groups.flatMap((group,i)=>group.map(g=>({...g,group:i,index:keyText([labels[i],g.title,g.goal,g.materials].join(" "))})));
const extras=[competicoes,datas,retiros,reflexoes,roteiros].flat();
type Form={task:string;theme:string;audience:string;duration:number;notes:string;groupSize:string;setting:string;materials:string};
export function localPlan(p:Form,library:Item[],songs:string[]){
 const t=p.theme.trim(),n=Number.parseInt(p.groupSize),mins=p.duration;
 const tokens=Array.from(new Set(keyText(t).split(/[^a-z0-9]+/).filter(w=>w.length>2||w==="fe")));
 const rank=(s:string)=>tokens.filter(w=>keyText(s).includes(w)).length;
 const noStuff=/nenhum|sem (objeto|materia)|nada/i.test(p.materials);
 const gamesForGroup=games.filter(g=>{
  const range=g.people.match(/(\d+) a (\d+) pessoas/);
  if(n&&(n<Number(g.people.match(/\d+/)?.[0]??1)||range&&n>Number(range[2])))return false;
  if(n%2&&/em duplas|número par/i.test(g.people)&&!/trios|preferencialmente/i.test(g.people))return false;
  if(/por equipe/.test(g.people)&&n&&n<2*Number(g.people.match(/\d+/)?.[0]??1))return false;
  if(noStuff&&!/nenhum|sem objetos/i.test(g.materials))return false;
  if(/sala|igreja|pequeno/i.test(p.setting)&&/corrida|correr|ao ar livre|espaço amplo/i.test(g.steps.join(" ")))return false;
  return Number(g.time.match(/\d+/)?.[0]??999)<=mins;
 });
 const score=(g:typeof games[number])=>rank(g.index)*5+Number(/adolescent|jovens/i.test(p.audience)&&[3,5,9].includes(g.group))+Number(!!p.materials&&g.index.includes(keyText(p.materials)));
 const g=gamesForGroup.sort((a,b)=>score(b)-score(a))[0];
 const bible=/medo|coragem|ansiedade/i.test(t)?"Isaías 41:10":/amor|amizade/i.test(t)?"João 15:12–13":/fé|confi/i.test(t)?"Hebreus 11:1":/perdão/i.test(t)?"Colossenses 3:13":"Tiago 1:22";
 const questions=["O que "+t+" significa para você?","Em que situação da semana esse tema apareceu?","Que dificuldade essa situação trouxe?","Que relação você vê entre a leitura de "+bible+" e o tema?","Como poderíamos ajudar alguém nessa situação?","Que atitude você pretende experimentar nesta semana?"];
 const open="Receba o grupo e apresente o tema “"+t+"”. Convide os participantes a responder em uma palavra, sem obrigar ninguém a falar.";
 const end="Convide cada pessoa a escolher uma atitude concreta sobre “"+t+"” e reserve um momento para oração.";
 const times=[.1,.2,.35,.2,.15].map(x=>Math.max(1,Math.floor(mins*x)));
 times[2]=times[2]!+mins-times.reduce((a,b)=>a+b,0);
 const stages=["Acolhida","Louvor","Leitura e reflexão","Participação em duplas","Encerramento"];
 const schedule=stages.map((x,i)=>times[i]+" min · "+x).join("\n");
 const reflection="Leia "+bible+" no contexto.\nObserve quem fala e a quem a passagem se dirige.\n"+questions[3]+"\n"+questions[4]+"\n"+end;
 const game=g?[g.title,g.people+" · "+g.time,"Materiais — "+g.materials,...g.steps,g.tip].join("\n"):"Em duplas, conversem por um minuto sobre o tema. Troquem os papéis e compartilhem uma ideia com o grupo.";
 const plans:Record<string,string>={roteiro:[schedule,open,questions[1],reflection].join("\n\n"),tempo:schedule,reflexao:reflection,abertura:open,encerramento:end,brincadeira:game,perguntas:questions.map((q,i)=>(i+1)+". "+q).join("\n")};
 const music=songs.filter(s=>rank(s)).sort((a,b)=>rank(b)-rank(a)).slice(0,4);
 const found=[...library.map(x=>({title:x.title,body:x.goal+" "+x.body})),...extras.map(x=>({title:x.title,body:x.goal})),...games.map(x=>({title:x.title,body:x.goal}))].map(x=>({...x,points:rank(x.title)*3+rank(x.body)})).filter(x=>x.points).sort((a,b)=>b.points-a.points).slice(0,4);
 return [[t,p.audience,mins+" min"].filter(Boolean).join(" · "),plans[p.task],p.notes&&"Notas do líder — "+p.notes,
 music.length?"Na sua biblioteca\n"+music.join("\n"):songs.length?"Nenhum título musical relacionado ao tema.":null,
 found.length&&"Para consultar no acervo\n"+found.map(x=>"• "+x.title+" — "+x.body.slice(0,95)).join("\n")].filter(Boolean).join("\n\n");
}
