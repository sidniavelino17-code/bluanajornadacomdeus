import {describe,it,expect} from "vitest";
import {invitation,styles,palettes} from "../lib/blue-art";
import {localPlan} from "../lib/blue-local";
describe("Assistente local",()=>{
 it("interpreta o convite sem enviar dados",()=>{
  const v=invitation("Convite para jovens, sábado às 18h, tema Vencendo o Medo, azul e dourado");
  expect(v.title).toBe("Vencendo o Medo");
  expect(v.when).toBe("sábado às 18h");
  expect(new Set(styles).size).toBe(108);
  expect(new Set(palettes.map(p=>p[0])).size).toBe(30);
  expect(styles.length*palettes.length).toBe(3240);
 });
 it("distribui até os minutos restantes",()=>{
  for(const duration of [5,7,15,59,60,93,240]){
   const result=localPlan({task:"tempo",theme:"coragem",audience:"jovens",duration,notes:"",materials:"",groupSize:"",setting:""},[],["Coragem"]);
   expect(result).toContain("Coragem");
   expect([...result.matchAll(/^(\d+) min · /gm)].reduce((n,m)=>n+Number(m[1]),0)).toBe(duration);
  }
 });
});
