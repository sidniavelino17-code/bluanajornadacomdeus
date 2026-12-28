import { expect, it } from "vitest";
import { attachGameKits, gameSheets, gameCards, selectKit, copyKit, type ReserveKit } from "@/lib/jogos-pdf";
import old from "@/data/dinamicas/jogos.json";
import reserve from "@/data/dinamicas/reserva.json";
import extras from "@/data/dinamicas/reserva-bluana.json";
import expansion from "@/data/dinamicas/reserva-expansao.json";

const category = "Jogos e desafios";
const key = (n:number) => category + ":" + (n-1);
const kits: Record<string, ReserveKit> = {...expansion.kits, ...extras, ...reserve};
for (const [id, rounds] of Object.entries(expansion.rounds)) {
  const base = kits[id];
  if (base) kits[id] = {...base, items:[...base.items, ...rounds]};
}
const originals = {...kits};
attachGameKits(kits);

it("vincula 45 atividades e 410 itens na ordem dos PDFs, sem duplicar jogos",()=>{
  expect(gameSheets).toHaveLength(45);
  expect(new Set(gameSheets.map(x=>x.title)).size).toBe(45);
  expect(gameSheets.flatMap(x=>x.steps)).toHaveLength(225);
  const items = gameSheets.flatMap((game,i)=>{
    const id = key(i+1);
    const kit = selectKit(kits,{key:id,title:game.title});
    expect(kit?.title).toBe(game.title);
    expect(kit?.extra?.title).toBe(old[i].title);
    expect(kit?.extra).toEqual(originals[id]);
    expect(game.title).toBe(i===36?"Corrida do Papel":old[i].title);
    game.steps.forEach((line,j)=>expect(line.startsWith((j+1)+". ")).toBe(true));
    for(const s of [game.goal,game.people,game.materials,game.time,game.tip,kit!.kit,kit!.prep,...kit!.items]){
      expect(s.trim()).not.toBe("");
      expect(s).not.toMatch(/Página \d+|\f|�/);
    }
    return kit!.items;
  });
  expect(items).toHaveLength(410);
  expect(items.filter(x=>x.includes(" → "))).toHaveLength(74);
});

it("preserva os IDs dos cartões favoritos e separa os dois roteiros",()=>{
  const ids=new Set<string>();
  gameSheets.forEach(({title},i)=>{
    const id = key(i+1);
    const cards=gameCards({key:id,title,category},kits[id]);
    for(const c of cards){
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      if(!c.id.includes("#pdf:")){
        const line=originals[id].items[Number(c.id.split("#")[1])];
        expect(c.question).toBe(line.split(" → ")[0]);
      }
    }
  });
  expect(ids.size).toBe(683);
  expect(kits[key(19)].kit).toContain("quadrados");
  expect(kits[key(19)].extra?.kit).toContain("Mapa");
  expect(selectKit(kits,{key:key(37),title:"Corrida de Papel"})).toBe(originals[key(37)]);
  expect(selectKit(kits,{key:key(37),title:"Outro título"})).toBeUndefined();
});

it("mantém perguntas e pistas no texto compartilhado e separa o gabarito",()=>{
  const password=kits[key(35)];
  expect(copyKit(password,true)).not.toMatch(/UNIDOS|UVA|SALMOS|Resposta:|→/i);
  expect(copyKit(password,false)).toContain("UNIDOS");
  expect(password.items.slice(0,6).map(x=>x.split(" → ")[1][0]).join("")).toBe("UNIDOS");
  expect(copyKit(kits[key(24)],true)).not.toMatch(/próxima pista|\(na porta\)/);
  expect(copyKit(kits[key(32)],true)).toContain("B) Noé");
  expect(copyKit(kits[key(32)],true)).not.toContain("certa:");
  for (const n of [4,17,21,24,28,31,32,35,43,45]) {
    expect(copyKit(kits[key(n)],true)).not.toContain(" → ");
    expect(copyKit(kits[key(n)],false)).toContain(" → ");
  }
  expect(kits[key(45)].items.filter(x=>x.startsWith("Microprova"))).toHaveLength(5);
});

it("não altera os demais grupos",()=>{
  for (const [id,kit] of Object.entries(originals)) {
    if(!id.startsWith(category+":")) expect(kits[id]).toBe(kit);
  }
});
