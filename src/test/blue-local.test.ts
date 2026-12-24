import {describe,it,expect} from "vitest";
import {pageTotal,pageOf,familySize,familyCount,styleCount,familyOf,families,familyStyles,invitation,styles,palettes,layouts,designAt,designNumber,totalDesigns,frames,finishes,lettering} from "../lib/blue-art";
import {localPlan} from "../lib/blue-local";
describe("Assistente local",()=>{
 it("interpreta o convite sem enviar dados",()=>{
  const v=invitation("Convite para jovens, sábado às 18h, tema Vencendo o Medo, azul e dourado");
  expect(v.title).toBe("Vencendo o Medo");
  expect(v.when).toBe("sábado às 18h");
  expect(new Set(styles).size).toBe(540);
  expect(families.length).toBe(65);
  expect(new Set(families.flatMap((_,i)=>familyStyles(i))).size).toBe(540);
  expect(new Set(palettes.map(p=>p[0])).size).toBe(30);
  expect(new Set(layouts).size).toBe(18);
  expect(frames.length).toBe(2500);
  expect(finishes.length).toBe(4000);
  expect(lettering.length).toBe(4000);
  for(const list of [frames,finishes,lettering])expect(new Set(list).size).toBe(list.length);
  expect(totalDesigns).toBe(BigInt(styleCount)*BigInt(palettes.length)*BigInt(layouts.length)*BigInt(frames.length)*BigInt(finishes.length)*BigInt(lettering.length));
  expect(familyCount).toBe(650000);
  expect(styleCount).toBe(540000000);
  expect(pageTotal).toBe(100);
  for(let f=0;f<65;f++){
   const ids=Array.from({length:pageTotal},(_,p)=>familyStyles(f,p)).flat();
   expect(new Set(ids).size).toBe(familySize(f));
   expect(pageOf(ids[ids.length-1]!)).toBe(99);
  }
  for(let i=0;i<familyCount;i++){
    for(const style of familyStyles(i))if(familyOf(style)!==i)throw Error(String(i));
  }
  for(const n of [93312000,93312001,4294967296,9331200000,9331200001,totalDesigns]) expect(designNumber(designAt(n))).toBe(BigInt(n));
  expect(designAt(18662401).style).toBe(108);
  expect(designAt(2332800)).toMatchObject({frame:4,typeface:0});
  expect(designAt(2332801)).toMatchObject({frame:0,typeface:1});
  expect(designAt(466560)).toMatchObject({style:107,palette:29,layout:17,finish:7,frame:0});
  expect(designAt(466561)).toMatchObject({style:0,palette:0,layout:0,finish:0,frame:1});
  expect(designAt(58320)).toMatchObject({style:107,palette:29,layout:17,finish:0});
  expect(designAt(58321)).toMatchObject({style:0,palette:0,layout:0,finish:1});
  for(let i=0n;i<=10000n;i++){
   const n=1n+(totalDesigns-1n)*i/10000n;
   const d=designAt(n);
   expect(designNumber(d)).toBe(n);
   expect(d.frame).toBeLessThan(frames.length);
   expect(d.finish).toBeLessThan(finishes.length);
   expect(d.typeface).toBeLessThan(lettering.length);
  }
  const legacy=93312000000000n,first=legacy*125n;
  for(const n of [legacy,legacy+1n,first,first+1n,totalDesigns])expect(designNumber(designAt(n))).toBe(n);
  expect(designAt(totalDesigns)).toMatchObject({frame:2499,finish:3999,typeface:3999});
  expect(()=>designAt(0n)).toThrow();
  expect(()=>designAt(totalDesigns+1n)).toThrow();
 });
 it("distribui até os minutos restantes",()=>{
  for(const duration of [5,7,15,59,60,93,240]){
   const result=localPlan({task:"tempo",theme:"coragem",audience:"jovens",duration,notes:"",materials:"",groupSize:"",setting:""},[],["Coragem"]);
   expect(result).toContain("Coragem");
   expect([...result.matchAll(/^(\d+) min · /gm)].reduce((n,m)=>n+Number(m[1]),0)).toBe(duration);
  }
 });
});
