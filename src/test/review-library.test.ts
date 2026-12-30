import {it,expect,vi,beforeEach} from "vitest";
import {replaceSetlist} from "@/lib/library";
const env=vi.hoisted(()=>({insert:vi.fn(),remove:vi.fn(),read:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:()=>({
  select:()=>({eq:env.read}),insert:env.insert,delete:()=>({eq:()=>({in:env.remove})})
})}}));
beforeEach(()=>{
 vi.resetAllMocks();
 env.read.mockResolvedValue({data:[{id:"old"}],error:null});
 env.insert.mockResolvedValue({error:null});
 env.remove.mockResolvedValue({error:null});
});
it("mantém o roteiro anterior se a inserção falhar",async()=>{
 env.insert.mockResolvedValue({error:{message:"falha"}});
 await expect(replaceSetlist("fju",["a"])).rejects.toThrow();
 expect(env.remove).not.toHaveBeenCalled();
});
it("não apaga o roteiro quando não há sugestões válidas",async()=>{
 await expect(replaceSetlist("fju",[])).rejects.toThrow();
 expect(env.remove).not.toHaveBeenCalled();
});
it("substitui apenas os itens anteriores após confirmar a gravação",async()=>{
 await replaceSetlist("fju",["a","b"]);
 expect(env.insert.mock.invocationCallOrder[0]).toBeLessThan(env.remove.mock.invocationCallOrder[0]);
 expect(env.remove).toHaveBeenCalledWith("id",["old"]);
});
