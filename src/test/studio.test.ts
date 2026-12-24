import {describe,it,expect} from "vitest";
import {archive,empty,fresh,put,splitText} from "../lib/studio";
describe("Estúdio BluAna",()=>{
 it("preserva versões ao restaurar uma edição",()=>{
  const first={...fresh(),title:"Primeiro"};
  const a=put(put(empty(),first),{...first,title:"Segundo"});
  const restored=put(a,a.history[0]!);
  expect(restored.items).toEqual([first]);
  expect(restored.history[0]?.title).toBe("Segundo");
  expect(archive.parse(JSON.parse(JSON.stringify(restored)))).toEqual(restored);
 });
 it("separa atividades sem confundir etapas e números",()=>{
  const a=splitText("1   Palmas\nParticipantes · Duração: 2 ou mais · 10 minutos | Materiais: Nenhum\nObjetivo\nUnir\nComo realizar\n1. Forme duplas\n2. Bata palmas\nDica para o líder: Alterne\n2   Outra\nParticipantes · Duração: 5 minutos","Brincadeira","Grupo");
  expect(a).toHaveLength(2);
  expect(a[0]?.title).toBe("Palmas");
  expect(a[0]?.tip).toBe("Alterne");
 });
 it("não aceita links externos em anexos",()=>{
  const a=put(empty(),{...fresh(),media:["https://example.org/a.mp3"]});
  expect(archive.safeParse(a).success).toBe(false);
 });
});
