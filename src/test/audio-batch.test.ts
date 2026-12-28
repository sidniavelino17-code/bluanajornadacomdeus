import { MEETINGS, categoriesFor } from "@/lib/meetings";
import { expect, it, vi } from "vitest";
import { destination, plan, runQueue, suggest, type Track } from "@/lib/audio-batch";

const empty = {meeting:"",category:""};
const choice = {meeting:"estudo-palavra",category:"busca"};
function track(name:string): Track {
  return {...suggest(name,empty,choice),entry:{id:name,owner:"user:1",created:0,file:{name} as File}};
}

it("lê dia, etapa e versão sem confundir palavras do título",()=>{
  expect(suggest("Quarta - Abertura - Minha Busca (Instrumental).mp3",empty,empty))
    .toMatchObject({meeting:"estudo-palavra",category:"inicio",title:"Minha Busca",variant:"fundo"});
  expect(suggest("FJU - Agitação - Vamos [Refrão].m4a",empty,empty))
    .toMatchObject({meeting:"fju",category:"fju-agitacao",variant:"refrao",title:"Vamos"});
  expect(suggest("Quarta Feira - Abertura (Instrumental).mp3",empty,empty))
    .toMatchObject({meeting:"estudo-palavra",category:"inicio",title:"Quarta Feira - Abertura",variant:"fundo"});
  expect(suggest("Fundo de oração.mp3",empty,empty).variant).toBe("fundo");
  expect(suggest("Canção (Ao vivo).mp3",empty,empty).title).toBe("Canção (Ao vivo)");
  expect(suggest("Paz.mp3",empty,empty).meeting).toBe("");
  expect(suggest("Domingo - Paz.mp3",choice,empty)).toMatchObject(choice);
});

it("recupera apenas destinos válidos do aparelho",()=>{
  expect(destination("incompleto")).toEqual(empty);
  expect(destination(JSON.stringify(choice))).toEqual(choice);
  expect(destination('{"meeting":"fju","category":"milagre"}')).toEqual({meeting:"fju",category:""});
});

it("agrupa as três versões de uma música e ignora faixas desmarcadas",()=>{
  const tracks = [track("Fé.mp3"),track("FE - Playback.wav"),track("Fé (Refrão).mp3"),{...track("Fé.mp3"),skip:true}];
  const {ready,blocked} = plan(tracks,[]);
  expect(ready).toHaveLength(1);
  expect(ready[0]?.tracks.map(t=>t.variant)).toEqual(["voz","fundo","refrao"]);
  expect(blocked.size).toBe(0);
});

it("não grava títulos existentes, versões repetidas ou destinos incompatíveis",()=>{
  expect(plan([track("Fe.mp3")],[" FÉ "]).ready).toHaveLength(0);
  expect(plan([track("Fé.mp3"),track("Fe.wav")],[]).blocked.size).toBe(2);
  expect(plan([track("Fé.mp3"),track("FJU - Fé - Instrumental.wav")],[]).ready).toHaveLength(0);
  expect(plan([{...track("Fé.mp3"),meeting:""}],[]).ready).toHaveLength(0);
});

it("pausa entre músicas e não executa as próximas após uma falha",async()=>{
  const {ready} = plan(["A.mp3","B.mp3","C.mp3"].map(track),[]);
  const send = vi.fn(async()=>{});
  expect(await runQueue(ready,()=>send.mock.calls.length>0,send)).toBe(1);
  const failing = vi.fn(async()=>{}).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("offline"));
  await expect(runQueue(ready,()=>false,failing)).rejects.toThrow("offline");
  expect(failing).toHaveBeenCalledTimes(2);
});

it.each([
  ["[4ª feira] Busca - Paz (PB).mp3","estudo-palavra","busca","Paz","fundo"],
  ["FJU_AGITAÇÃO_Caminho_do_Bem_PB.mp3","fju","fju-agitacao","Caminho do Bem","fundo"],
  ["QUA-Busca-Paz-PB.mp3","estudo-palavra","busca","Paz","fundo"],
  ["[DOM] - Oração Milagre - A Luz (Com voz) @cancoesiurd.mp3","reuniao-familia","milagre","A Luz","voz"],
  ["4ª_FEIRA - Minha Busca (Ao vivo) (PB).mp3","estudo-palavra","","Minha Busca (Ao vivo)","fundo"],
  ["TDA | Oferta | Paz [Só Refrão].mp3","terapia-amor","primicias","Paz","refrao"],
  ["Domingo - FJU - Agitação - Encontro (1).mp3","fju","fju-agitacao","Encontro","voz"],
  ["#SEX • Corinhos • Canto (Sem voz).ogg","ponto-luz","corinhos","Canto","fundo"],
])("separa os marcadores de %s",(name,meeting,category,title,variant)=>{
  expect(suggest(name,empty,empty)).toMatchObject({meeting,category,title,variant,review:""});
});

it("preserva expressões e qualificadores do título",()=>{
  expect(suggest("Minha_Busca.mp3",empty,empty).title).toBe("Minha Busca");
  expect(suggest("Minha_Voz.mp3",empty,empty).title).toBe("Minha Voz");
  expect(suggest("Paz (Ao vivo) [Acústico] - PB.mp3",empty,empty).title).toBe("Paz (Ao vivo) [Acústico]");
});

it("não usa o histórico para resolver dias contraditórios",()=>{
  expect(suggest("QUA - DOM - Paz.mp3",empty,choice).meeting).toBe("");
  expect(suggest("QUA - DOM - Paz.mp3",choice,empty).meeting).toBe(choice.meeting);
});

it("pede conferência de versão ou etapa antes do envio",()=>{
  const conflict=track("Paz (Voz) [Refrão].mp3");
  expect(plan([conflict],[]).ready).toHaveLength(0);
  expect(plan([{...conflict,review:"",variant:"refrao"}],[]).ready).toHaveLength(1);
  expect(plan([track("FJU - Oferta - Caminho.mp3")],[]).ready).toHaveLength(0);
  expect(plan([track("QUA - Busca - Oferta - Caminho.mp3")],[]).ready).toHaveLength(0);
});

it("reconhece as etapas disponíveis para cada reunião do catálogo",()=>{
  for (const m of MEETINGS) for (const c of categoriesFor(m)) {
    const file = m.name+" - "+c.label+" - Caminho (Instrumental).mp3";
    expect(suggest(file,empty,empty)).toMatchObject({
      meeting:m.id,category:c.id,title:"Caminho",variant:"fundo",review:"",
    });
  }
});
