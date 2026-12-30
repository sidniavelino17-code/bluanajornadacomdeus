import {it,expect} from "vitest";
import {fresh,empty,put} from "../lib/studio";
import {preparationKind,validDuration,combineCatalog,mayPublish,changeCatalog} from "../lib/studio-policy";
it("salva uma dinâmica gerada entre as brincadeiras",()=>{
 const game={...fresh(preparationKind("brincadeira")),title:"Em dupla",body:"Formem duplas"};
 expect(put(empty(),game).items.filter(x=>x.type==="Brincadeira")).toEqual([game]);
 expect(["perguntas","reflexao","roteiro"].map(preparationKind)).toEqual(["Pergunta","Mensagem","Roteiro"]);
});
it("aplica os limites da reunião também ao modelo local",()=>{
 expect([NaN,0,4,5,7.5,240,241].map(validDuration)).toEqual([false,false,false,true,false,true,false]);
});
it("mantém a edição local e versões distintas com o mesmo título",()=>{
 const local={...fresh(),title:"Mesmo título"};
 const other={...local,id:"other"};
 expect(combineCatalog([local],[{...local,title:"Anterior"},other])).toEqual([local,other]);
});
it("só aceita permissão administrativa booleana explícita",()=>{
 for(const v of [undefined,null,{}, {admin:true},{studio_admin:"true"},{studio_admin:1},{studio_admin:false}])expect(mayPublish(v)).toBe(false);
 expect(mayPublish({studio_admin:true})).toBe(true);
});
it("recusa revisão antiga e publicação sem título",()=>{
 const edit={item:{...fresh(),title:"  "},revision:"v1",remove:false};
 expect(()=>changeCatalog([],"v1",edit)).toThrow(/título/);
 expect(()=>changeCatalog([],"v2",{...edit,remove:true})).toThrow(/Recarregue/);
});
it("atualiza por identificação e retira sem alterar a lista de origem",()=>{
 const item={...fresh(),title:"Novo"};
 const old=[{...item,title:"Anterior"}];
 const change={item,revision:"a",remove:false};
 expect(changeCatalog(old,"a",change)).toEqual([item]);
 expect(changeCatalog(old,"a",{...change,remove:true})).toEqual([]);
 expect(old[0]?.title).toBe("Anterior");
});
