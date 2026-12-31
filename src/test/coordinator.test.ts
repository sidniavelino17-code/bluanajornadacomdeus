import {expect,it,vi} from "vitest";
import {coordinate,coordinatorRequest} from "../lib/coordinator";
const actor="00000000-0000-4000-8000-000000000001";
const id="00000000-0000-4000-8000-000000000002";
function scenario(admin:boolean){
 const roles=new Map<string,Record<string,unknown>>([[actor,{studio_admin:admin}],[id,{}]]);
 const read=vi.fn(async(key:string)=>({id:key,app_metadata:roles.get(key)??{}}));
 const write=vi.fn(async(key:string,patch:Record<string,unknown>)=>{
  roles.set(key,{...roles.get(key),...patch});
  return read(key);
 });
 const run=(key:string,data:unknown)=>coordinate(key,coordinatorRequest.parse(data),read,write);
 return {run,read,write};
}
it("libera até revogar sem conceder administração",async()=>{
 const {run,write}=scenario(true);
 await run(actor,{action:"grant",id});
 expect(await run(id,{action:"self"})).toEqual({id,enabled:true});
 await expect(run(id,{action:"grant",id:actor})).rejects.toThrow();
 await run(actor,{action:"grant",id});
 expect(write).toHaveBeenCalledTimes(1);
 await run(actor,{action:"revoke",id});
 expect((await run(id,{action:"self"})).enabled).toBe(false);
});
it.each(["check","grant","revoke"])("nega %s antes de consultar terceiros",async action=>{
 const {run,read,write}=scenario(false);
 await expect(run(actor,{action,id})).rejects.toThrow();
 expect(read).toHaveBeenCalledTimes(1);
 expect(write).not.toHaveBeenCalled();
});
it("não altera a própria conta nem aceita campos extras",async()=>{
 const {run,write}=scenario(true);
 await expect(run(actor,{action:"grant",id:actor})).rejects.toThrow();
 expect(coordinatorRequest.safeParse({action:"grant",id,studio_admin:true}).success).toBe(false);
 expect(write).not.toHaveBeenCalled();
});

it("delega apenas a gestão de coordenadores e preserva o histórico",async()=>{
 const {run}=scenario(true);
 const third="00000000-0000-4000-8000-000000000003";
 await run(actor,{action:"promote",id});
 expect((await run(id,{action:"self"})).delegate).toBe(true);
 for(const action of ["promote","dismiss"])await expect(run(id,{action,id:third})).rejects.toThrow();
 await expect(run(id,{action:"revoke",id:actor})).rejects.toThrow();
 await expect(run(id,{action:"grant",id})).rejects.toThrow();
 expect(await run(id,{action:"grant",id:third})).toEqual({id:third,enabled:true});
 await run(id,{action:"revoke",id:third});
 expect((await run(actor,{action:"check",id:third})).history?.map(e=>e.action)).toEqual(["revoke","grant"]);
 await run(actor,{action:"promote",id:third});
 await expect(run(id,{action:"revoke",id:third})).rejects.toThrow();
 await run(actor,{action:"dismiss",id});
 expect((await run(id,{action:"self"})).enabled).toBe(false);
 await expect(run(id,{action:"check",id:third})).rejects.toThrow();
});
