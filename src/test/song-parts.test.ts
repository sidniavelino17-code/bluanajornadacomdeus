import {expect,it} from "vitest";
import {identify} from "@/lib/song-parts";
import {combine,cards} from "@/lib/song-cards";
it("agrupa versões em qualquer ordem sem confundir piano com voz",()=>{
 const rows=["PR","B","F","R","P","RB"].map((p,i)=>({title:"Exemplo ("+p+")",link:"https://t.me/cancoesIURD/"+(i+1)}));
 const list=cards(rows,[],{},[]);
 expect(list).toHaveLength(1);
 expect(list[0]!.items.map(r=>r.part)).toEqual(["PR","B","F","R","P","BR"]);
 expect(identify("Exemplo (BR).mp3").part).toBe("BR");
 expect(identify("Exemplo (Ao vivo)").title).toBe("Exemplo (Ao vivo)");
});
it("mantém letra e destino quando outra versão chega",()=>{
 const first={title:"Exemplo",meeting:"prosperidade",category:"entrega",link:"a"};
 const rows=combine([first],[{title:"Exemplo",link:"",lyrics:"Texto de teste"}, {title:"Exemplo (PR)",link:"b"}]);
 expect(cards(rows,[],{},[])[0]).toMatchObject({meeting:"prosperidade",category:"entrega",lyrics:"Texto de teste"});
});
