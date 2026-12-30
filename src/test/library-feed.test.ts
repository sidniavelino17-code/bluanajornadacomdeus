import {it,expect} from "vitest";
import {matchGroups} from "@/components/library-feed";
import {cards} from "@/lib/song-cards";
const groups=cards([{title:"Canção (P)",artist:"André",link:"https://t.me/teste/1"},{title:"Canção (F)",link:"https://t.me/teste/2"}],[],{},[]).map(g=>({...g,meeting:"segunda",category:"inicio"}));
it("agrupa versões e anexa links uma única vez",()=>{
 const r=matchGroups(groups,[{id:"1",title:"Canção"},{id:"2",title:"Canção"}],"");
 expect(r.extra).toHaveLength(0);
 expect(r.attached.size).toBe(1);
 expect(r.attached.get("1")?.items).toHaveLength(2);
});
it("filtra as fichas do Telegram por título, artista, reunião e etapa",()=>{
 expect(matchGroups(groups,[],"andre","segunda","inicio").extra).toHaveLength(1);
 expect(matchGroups(groups,[],"cancao").extra).toHaveLength(1);
 expect(matchGroups(groups,[],"","sexta").extra).toHaveLength(0);
 expect(matchGroups(groups,[],"","segunda","busca").extra).toHaveLength(0);
});
