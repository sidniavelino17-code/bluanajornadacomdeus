// @vitest-environment node
import {it,expect,vi,afterEach} from "vitest";
import {catalogSession} from "../lib/catalog-session.server";
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
const request=()=>new Request("https://example.invalid/api/catalog-session",{method:"POST",headers:{Authorization:"Bearer a.b.c"}});
it("não aceita identidade enviada no corpo",async()=>{
 const res=await catalogSession(new Request(request().url,{method:"POST",body:'{"id":"me"}'}));
 expect(res.status).toBe(401);
});
it("retorna apenas o id validado pelo backend configurado",async()=>{
 vi.stubEnv("SUPABASE_URL","https://auth.invalid/");
 vi.stubEnv("SUPABASE_PUBLISHABLE_KEY","example");
 const mock=vi.fn().mockResolvedValue(Response.json({id:"me",email:"hidden"}));
 vi.stubGlobal("fetch",mock);
 const res=await catalogSession(request());
 expect(await res.json()).toEqual({id:"me"});
 expect(mock.mock.calls[0][0]).toBe("https://auth.invalid/auth/v1/user");
 expect(res.headers.get("Cache-Control")).toContain("no-store");
});
