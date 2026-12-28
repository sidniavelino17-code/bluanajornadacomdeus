import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PART, transfer, checkpointKey } from "@/lib/audio-resume";
import { savedSignatures } from "@/lib/audio-check";
import { learn, recall, smartDraft, type Group } from "@/lib/audio-batch";

const base="https://storage.example.test";
const location=base+"/storage/v1/upload/resumable/123";
const send=vi.fn();
const fallback=vi.fn(async()=>"legacy");
function response(code:number, values:Record<string,string>={}) {
  return {status:code,ok:code>=200&&code<300,headers:{get:(name:string)=>values[name]??null}};
}
function input(){
  return {
    file:new File([new Uint8Array(PART+20)],"test.mp3",{type:"audio/mpeg"}),
    user:"test", id:"entry", bucket:"audio", signature:"a".repeat(64),base,
    headers:async()=>({Authorization:"Bearer fixture"}),fallback,
    paused:()=>false,progress:vi.fn(),
  };
}
beforeEach(()=>{
  localStorage.clear();
  if(!crypto.randomUUID) Object.defineProperty(crypto,"randomUUID",{value:randomUUID,configurable:true});
  send.mockReset();
  fallback.mockClear();
  vi.stubGlobal("fetch",send);
});
afterEach(()=>vi.unstubAllGlobals());

it("reconsulta a posição real após falha e envia apenas os bytes pendentes",async()=>{
  const t=input();
  send.mockResolvedValueOnce(response(201,{Location:location}))
    .mockResolvedValueOnce(response(204,{"Upload-Offset":String(PART)}))
    .mockRejectedValueOnce(new Error("offline"));
  await expect(transfer(t)).rejects.toThrow("interrompida");
  expect(send.mock.calls[1]![1].body.size).toBe(PART);
  expect(localStorage.getItem(checkpointKey(t.user,t.id))).not.toContain("Bearer");
  send.mockResolvedValueOnce(response(200,{"Upload-Offset":String(PART+5)}))
    .mockResolvedValueOnce(response(204,{"Upload-Offset":String(t.file.size)}));
  const path=await transfer(t);
  expect(send.mock.calls[3]![1].method).toBe("HEAD");
  expect(send.mock.calls[4]![1].body.size).toBe(15);
  expect(t.progress).toHaveBeenLastCalledWith(t.file.size);
  expect(localStorage.getItem(checkpointKey(t.user,t.id))).toBeNull();
  expect(savedSignatures([{audio_path:path,backing_path:null,chorus_path:null}]).has(t.signature)).toBe(true);
});
it("usa o envio anterior se a criação em partes não estiver disponível",async()=>{
  send.mockResolvedValueOnce(response(405));
  expect(await transfer(input())).toBe("legacy");
});
it("não repassa credenciais para outro domínio nem aceita posições inválidas",async()=>{
  send.mockResolvedValueOnce(response(201,{Location:"https://other.example.test/file"}));
  await expect(transfer(input())).rejects.toThrow("inválido");
  expect(send).toHaveBeenCalledTimes(1);
  send.mockResolvedValueOnce(response(201,{Location:location})).mockResolvedValueOnce(response(204,{"Upload-Offset":"0"}));
  await expect(transfer(input())).rejects.toThrow("inesperada");
});
it("retoma uma pausa, renovando sessão expirada de upload",async()=>{
  const t=input();
  let paused=false;
  t.paused=()=>paused;
  t.progress.mockImplementationOnce(()=>{paused=true;});
  send.mockResolvedValueOnce(response(201,{Location:location}));
  await expect(transfer(t)).rejects.toThrow("pausado");
  paused=false;
  send.mockResolvedValueOnce(response(410)).mockResolvedValueOnce(response(201,{Location:location}))
    .mockResolvedValueOnce(response(204,{"Upload-Offset":String(PART)}))
    .mockResolvedValueOnce(response(204,{"Upload-Offset":String(t.file.size)}));
  await transfer(t);
  expect(send.mock.calls.map(c=>c[1].method)).toEqual(["POST","HEAD","POST","PATCH","PATCH"]);
});
it("lembra o destino por versão, respeita o nome e a escolha manual",()=>{
  const empty={meeting:"",category:""};
  const last={meeting:"fju",category:"fju-inicio"};
  const group={meeting:"estudo-palavra",category:"busca",tracks:[{variant:"fundo"}]} as Group;
  const once=learn({},group);
  const twice=recall(JSON.stringify(learn(once,group)));
  expect(smartDraft("Paz - PB.mp3",empty,last,once).meeting).toBe("fju");
  expect(smartDraft("Paz - PB.mp3",empty,last,twice)).toMatchObject({meeting:"estudo-palavra",category:"busca",learned:true});
  expect(smartDraft("DOM - Paz - PB.mp3",empty,last,twice).meeting).toBe("reuniao-familia");
  expect(smartDraft("Paz - PB.mp3",last,empty,twice).meeting).toBe("fju");
  expect(smartDraft("Paz.mp3",empty,last,twice).meeting).toBe("fju");
});

it("envio convencional respeita a pausa e não usa a sessão anterior",async()=>{
  const t=input();
  t.base="";
  t.paused=()=>true;
  await expect(transfer(t)).rejects.toThrow("pausado");
  expect(fallback).not.toHaveBeenCalled();
  t.paused=()=>false;
  await transfer(t);
  expect(send).not.toHaveBeenCalled();
  expect(t.progress).toHaveBeenCalledWith(t.file.size);
});
