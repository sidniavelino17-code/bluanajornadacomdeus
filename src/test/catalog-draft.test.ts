import {it,expect} from "vitest";
import {catalogDraft,type CatalogGroup} from "@/lib/catalog-draft";
import {songsForMeeting} from "@/lib/meetings";
const group:CatalogGroup={id:"teste",title:"Teste",meeting:"prosperidade",category:"inicio",lyrics:"Texto",items:[{title:"Teste",artist:"Autor",link:"https://t.me/exemplo/123"}],files:[]};
it("prepara um cadastro para a reunião sem tratar links como áudio",()=>{
 const draft=catalogDraft(group);
 expect(draft).toMatchObject({title:"Teste",artist:"Autor",lyrics:"Texto",category:"inicio",audio:undefined});
 expect(draft).not.toHaveProperty("link");
 expect(songsForMeeting([{meetings:[draft.meeting]}],"prosperidade")).toHaveLength(1);
});
it("separa arquivos locais em principal, fundo e refrão",()=>{
 const draft=catalogDraft({...group,files:(["F","PR","P"] as const).map(part=>({title:"Teste",id:part,part,file:{name:part} as File}))});
 expect([draft.audio?.name,draft.backing?.name,draft.chorus?.name]).toEqual(["P","F","PR"]);
});
