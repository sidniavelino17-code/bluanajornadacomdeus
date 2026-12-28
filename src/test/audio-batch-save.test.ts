import { randomUUID } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { saveBatchGroup } from "@/lib/library";
import { plan, suggest } from "@/lib/audio-batch";

const api = vi.hoisted(()=>({
  upload:vi.fn(), remove:vi.fn(), insert:vi.fn(), single:vi.fn(), getSession:vi.fn(),
}));
vi.mock("@/integrations/supabase/client",()=>({
  supabase:{
    auth:{getSession:api.getSession},
    storage:{from:()=>({upload:api.upload,remove:api.remove})},
    from:()=>({insert:api.insert}),
  },
}));

beforeEach(()=>{
  vi.resetAllMocks();
  if (!crypto.randomUUID) Object.defineProperty(crypto,"randomUUID",{value:randomUUID,configurable:true});
  api.getSession.mockResolvedValue({data:{session:{user:{id:"local"}}}});
  api.upload.mockResolvedValue({error:null});
  api.remove.mockResolvedValue({error:null});
  api.insert.mockReturnValue({select:()=>({single:api.single})});
  api.single.mockResolvedValue({data:{id:"file-0"},error:null});
});

function group() {
  const dest={meeting:"fju",category:"fju-inicio"};
  const tracks=["Encontro.mp3","Encontro - Fundo.mp3","Encontro - Refrão.mp3"].map((name,i)=>({
    ...suggest(name,dest,dest),
    entry:{id:"file-"+i,owner:"user:local",created:1,file:new File(["fixture"],name,{type:"audio/mpeg"})},
  }));
  return plan(tracks,[]).ready[0]!;
}

it("salva três arquivos como uma única música sem substituir registros",async()=>{
  await saveBatchGroup("local",group());
  expect(api.upload).toHaveBeenCalledTimes(3);
  expect(api.insert).toHaveBeenCalledTimes(1);
  expect(api.insert).toHaveBeenCalledWith(expect.objectContaining({
    title:"Encontro",meetings:["fju"],category:"fju-inicio",id:"file-0",user_id:"local",
    audio_path:api.upload.mock.calls[0]![0],backing_path:api.upload.mock.calls[1]![0],chorus_path:api.upload.mock.calls[2]![0],
  }));
  expect(api.remove).not.toHaveBeenCalled();
});

it("limpa a primeira versão se a segunda falhar antes do cadastro",async()=>{
  api.upload.mockResolvedValueOnce({error:null}).mockResolvedValueOnce({error:{message:"offline"}});
  await expect(saveBatchGroup("local",group())).rejects.toThrow();
  expect(api.insert).not.toHaveBeenCalled();
  expect(api.remove).toHaveBeenCalledWith([api.upload.mock.calls[0]![0]]);
});

it("interrompe quando muda a conta",async()=>{
  api.getSession.mockResolvedValue({data:{session:{user:{id:"outra"}}}});
  await expect(saveBatchGroup("local",group())).rejects.toThrow("conta mudou");
  expect(api.upload).not.toHaveBeenCalled();
});

it("preserva os áudios quando a resposta do cadastro é incerta",async()=>{
  api.single.mockResolvedValue({data:null,error:{code:"",message:"timeout"}});
  await expect(saveBatchGroup("local",group())).rejects.toThrow("confirmar");
  expect(api.remove).not.toHaveBeenCalled();
});
