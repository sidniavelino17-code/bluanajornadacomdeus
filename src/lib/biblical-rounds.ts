import scenes from "@/data/biblical-scenes.json";
import type { Card } from "./dynamic-cards";

export const jokeModes = ["Piadas e pegadinhas rápidas", "Grupo sem foto", "Caça ao intruso", "Plantão de notícias", "Dublagem trocada", "Duelo de pistas", "Humor bíblico", "Pegadinhas de atenção", "Trocadilho e humor", "Perguntas com rasteiras"];
type Story = (typeof scenes)[number];

function pair(left: Story, right: Story, mode: number, seed: number): Card {
  const [a,b] = seed % 2 ? [left,right] : [right,left];
  const [first,second] = Math.floor(seed/2) % 2 ? [a,b] : [b,a];
  const [x,y] = Math.floor(seed/4) % 2 ? [a,b] : [b,a];
  const context = {
    ref: a.ref+" • "+b.ref,
    note: a.name+" "+a.fact+". "+b.name+" "+b.fact+".",
    kind: jokeModes[mode], generated: true, mode, options: [],
    scenes: [a.name,b.name]
  };
  switch(mode) {
    case 1:
      return {...context,level:3,
        q: "Sumiram os nomes do grupo! Quem mandaria estes áudios?\n\n1. “"+a.line+"”\n2. “"+b.line+"”",
        a: "1. "+a.name+". 2. "+b.name+"."};
    case 2:
      return {...context,level:2,
        q: "No ensaio, a cena é esta: "+a.name+" "+a.fact+". Qual pista combina melhor com outro personagem? Diga quem é.\n\nA) "+first.clue+"\nB) "+second.clue,
        a: (first===b?"A":"B")+" é a intrusa. Personagem: "+b.name+"."};
    case 3:
      return {...context,level:2,
        q: "O jornal misturou duas notícias. Na ficha “"+a.name+"”, qual delas deve sair? A quem ela pertence?\n\n1. "+first.fact+"\n2. "+second.fact,
        a: "A notícia "+(first===b?"1":"2")+" está na ficha errada. Personagem: "+b.name+"."};
    case 4:
      return {...context,level:1,
        q: "Teste de dublagem! Escalação certa ou papéis trocados?\n\n"+x.name+" — “"+a.line+"”\n"+y.name+" — “"+b.line+"”",
        a: x===a?"Escalação certa":"Papéis trocados",
        note: "Primeira fala: "+a.name+". Segunda: "+b.name+". "+context.note,
        options:["Escalação certa","Papéis trocados"],
      };
    default:
      return {...context,level:3,
        q: "Uma equipe recebeu a pista “"+a.clue+"”. A outra recebeu este bilhete: “"+b.line+"” Quem cada equipe precisa representar?",
        a: "Equipe da pista: "+a.name+". Equipe do bilhete: "+b.name+"."};
  }
}

export function appendBibleRounds(cards: Card[]) {
  scenes.forEach(({q,a,ref,fact,name},i)=>cards.push({
    q,a,ref,note:name+" "+fact+".",generated:false,kind:"Humor e atenção",
    options:[],level:1+i%3,mode:0,scenes:[name]
  }));
  // Round-robin: every unordered pair occurs once. Keep the order stable for saved rounds.
  const ring=scenes.slice();
  for(let round=0;round<ring.length-1;round++){
    for(let i=0;i<ring.length/2;i++){
      const other=ring.length-1-i;
      const seed=((round+7)*7919+(i+11)*104729) % 997;
      cards.push(pair(ring[i],ring[other],1+(round+i)%5,seed));
    }
    ring.splice(1,0,ring.pop()!);
  }
  appendTrios(cards);
}

// Keep the original 5,250 positions intact for local progress.
function appendTrios(cards: Card[]) {
  const offsets: [number,number][]=[];
  for(let d=1;d<=12;d++){
    for(let e=d+1;e<=13;e++) offsets.push([d,d+e]);
  }
  // Append only, since saved progress uses card indices. The three
  // circular gaps d < e < 100-d-e uniquely identify each rotation family.
  for(let e=14;offsets.length<402;e++){
    for(let d=1;d<e&&offsets.length<402;d++) offsets.push([d,d+e]);
  }
  // 37 is coprime to 100. Each gap pattern has a unique largest gap.
  const get=(i:number)=>scenes[(i*37)%100];
  offsets.forEach(([d,e],round)=>{
    for(let i=0;i<100;i++){
      const n=round*100+i;
      const mode=6+(Math.floor(i/25)+round)%4;
      const trio=[get(i),get(i+d),get(i+e)];
      const base={
        mode,generated:true,kind:jokeModes[mode],options:[] as string[],
        scenes:trio.map(c=>c.name),ref:trio.map(c=>c.ref).join(" • "),
        note:trio.map(c=>c.name+" "+c.fact+".").join("\n")
      };
      const list=(fn:(c:Story,k:number)=>string)=>trio.map((c,k)=>(k+1)+". "+fn(c,k)).join("\n");
      const pos=(round*7+i*5)%3;
      if(n>=7800 && mode===6){
        cards.push({...base,level:1,
          q:"O grupo ficou sem foto de perfil! Qual destas mensagens seria de "+trio[pos].name+"?\n\n"+list(c=>"“"+c.line+"”"),
          a:String(pos+1),options:["1","2","3"]});
      } else if(n>=7800 && mode===7){
        cards.push({...base,level:2,
          q:"O museu misturou as etiquetas! Qual pista combina com "+trio[pos].name+"?\n\n"+list(c=>c.clue),
          a:String(pos+1),options:["1","2","3"]});
      } else if(n>=7800 && mode===8){
        cards.push({...base,level:2,
          q:"Duelo de humor! Cada jogador inventa um final antes de ouvir os trocadilhos.\n\n"+list(c=>c.setup),
          a:list(c=>c.punch)});
      } else if(mode===6){
        const cast=[...trio];
        if(n%2) cast.reverse();
        cast.push(...cast.splice(0,pos));
        cards.push({...base,level:1,
          q:"Quem postou cada status? Os perfis são "+cast.map(c=>c.name).join(" • ")+".\n\n"+list(c=>"“"+c.line+"”"),
          a:list(c=>c.name)});
      } else if(mode===7){
        const order=[0,1,2];
        const j=(pos+1)%3;
        [order[pos],order[j]]=[order[j],order[pos]];
        cards.push({...base,level:2,
          q:"Trocaram duas legendas. Qual ficou no lugar certo?\n\n"+list((c,k)=>c.name+" — "+trio[order[k]].clue),
          a:trio[(pos+2)%3].name,options:trio.map(c=>c.name)});
      } else if(mode===8){
        cards.push({...base,level:2,
          q:"Desafio de trocadilhos! Uma pergunta por jogador. Quem acerta as três?\n\n"+list(c=>c.setup),
          a:list(c=>c.punch)});
      } else {
        const count=(round+Math.floor(i/3))%3;
        const order=count===0?[1,2,0]:[0,1,2];
        if(count===1){
          const j=(pos+1)%3;
          [order[pos],order[j]]=[j,pos];
        }
        cards.push({...base,level:3,
          q:"Quantas fichas estão corretas? Cuidado, pode ser nenhuma!\n\n"+list((c,k)=>c.name+" — "+trio[order[k]].fact),
          a:["Nenhuma","Uma","Três"][count],options:["Nenhuma","Uma","Três"]});
      }
    }
  });
}
