import { describe, expect, it } from "vitest";
import { isCorinho, parseLyrics, activeLyric } from "../lib/corinho";
describe("Smart Player",()=>{
 it("restringe corinhos a terça e sexta",()=>{
  expect(isCorinho("corrente-70","corinhos")).toBe(true);
  expect(isCorinho("ponto-luz","corinhos")).toBe(true);
  for(const id of ["prosperidade","estudo-palavra","terapia-amor","jejum-coletivo","reuniao-familia","fju",null]) expect(isCorinho(id,"corinhos")).toBe(false);
  expect(isCorinho("ponto-luz","inicio")).toBe(false);
  expect(isCorinho("corrente-70","entrega")).toBe(false);
 });
 it("ordena versos e acompanha retorno e avanço",()=>{
  const lines=parseLyrics("[00:20]B\n[00:10.50]A\n[00:99]inválido");
  expect(lines).toEqual([{time:10.5,text:"A"},{time:20,text:"B"}]);
  expect([0,10.5,21,11,0].map(t=>activeLyric(lines,t))).toEqual([-1,0,1,0,-1]);
 });
 it("aceita letra sem marcações sem inventar tempos",()=>expect(parseLyrics("Texto próprio")).toEqual([]));
});
