import {expect,it} from "vitest";
import {smart,id3,coded} from "@/lib/audio-smart";
import {LIBRARY_MEETINGS,PURPOSES} from "@/lib/meetings";
const empty={meeting:"",category:""};
it("recupera título ID3 e rejeita quadro truncado",()=>{
  const bytes=Uint8Array.from([73,68,51,3,0,0,0,0,0,14,84,73,84,50,0,0,0,4,0,0,3,80,97,122]);
  expect(id3(bytes)).toBe("Paz");
  expect(id3(bytes.slice(0,22))).toBe("");
  expect(coded("AUD_837261")).toBe(true);
  expect(smart("173829192.mp3",empty,empty,[]).title).toBe("");
});
it("combina temas, finalidade e versão sem mudar roteiro",()=>{
  expect(smart("Guerra espiritual.mp3",empty,empty,[]).category).toBe("guerra");
  expect(PURPOSES).toHaveLength(10);
  expect(LIBRARY_MEETINGS).toHaveLength(9);
  expect(smart("Cura - Fundo de oração.mp3",empty,empty,[])).toMatchObject({meeting:"corrente-70",category:"fundos",variant:"fundo"});
  expect(smart("Santa Ceia - Reuniões especiais.mp3",empty,empty,[])).toMatchObject({meeting:"especiais",category:"ceia"});
});
it("respeita o destino escolhido antes do histórico",()=>{
  const saved={meeting:"fju",category:"louvor",variant:"voz" as const,cue:"louvor"};
  expect(smart("Louvor novo.mp3",empty,empty,[saved]).meeting).toBe("fju");
  expect(smart("Louvor novo.mp3",{meeting:"prosperidade",category:"oracao"},empty,[saved]).category).toBe("oracao");
});
