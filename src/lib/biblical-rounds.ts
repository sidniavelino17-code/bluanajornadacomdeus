import scenes from "@/data/biblical-scenes.json";
import type { Card } from "./dynamic-cards";

export const jokeModes = ["Piadas e pegadinhas rápidas", "Grupo sem foto", "Caça ao intruso", "Plantão de notícias", "Dublagem trocada", "Duelo de pistas"];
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
}
