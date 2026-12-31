import {z} from "zod";
import {mayPublish} from "./studio-policy";

export const coordinatorRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("self")}).strict(),
 z.object({action:z.literal("check"),id:z.string().uuid()}).strict(),
 z.object({action:z.literal("grant"),id:z.string().uuid()}).strict(),
 z.object({action:z.literal("revoke"),id:z.string().uuid()}).strict(),
 z.object({action:z.literal("promote"),id:z.string().uuid()}).strict(),
 z.object({action:z.literal("dismiss"),id:z.string().uuid()}).strict(),
]);
type Account={id:string;app_metadata:Record<string,unknown>};
const event=z.object({by:z.string().uuid(),at:z.number(),action:z.enum(["grant","revoke","promote","dismiss"])});
export type Access={id:string;enabled:boolean;delegate?:boolean;history?:z.infer<typeof event>[]};
export async function coordinate(actor:string,input:z.infer<typeof coordinatorRequest>,
 read:(id:string)=>Promise<Account>,write:(id:string,patch:Record<string,unknown>)=>Promise<Account>):Promise<Access>{
 const current=await read(actor);
 const admin=mayPublish(current.app_metadata);
 const delegate=!admin&&current.app_metadata?.studio_subadmin===true;
 if(input.action==="self")return {id:actor,enabled:admin||delegate||current.app_metadata?.studio_coordinator===true,...(delegate?{delegate:true}:{})};
 const senior=input.action==="promote"||input.action==="dismiss";
 if((!admin&&(!delegate||senior))||input.id.toLowerCase()===actor.toLowerCase())throw new Error("Acesso restrito");
 function status(account:Account){
  const m=account.app_metadata??{};
  const sub=m.studio_subadmin===true;
  if(mayPublish(m)||(!admin&&sub))throw new Error("Conta protegida");
  const history=event.array().safeParse(m.studio_access_log);
  return {id:account.id,enabled:sub||m.studio_coordinator===true,delegate:sub,
    history:history.success?history.data:[]};
 }
 const before=status(await read(input.id));
 const visible=(a:typeof before)=>admin?a:{id:a.id,enabled:a.enabled};
 if(input.action==="check")return visible(before);
 if(before.delegate!==(input.action==="dismiss"))throw new Error("Consulte a conta novamente");
 const enabled=input.action==="grant"||input.action==="promote";
 if(!senior&&before.enabled===enabled)return visible(before);
 const log=[{by:actor,at:Date.now(),action:input.action},...(before.history??[])].slice(0,10);
 const result=status(await write(input.id,{studio_coordinator:input.action==="grant",
  ...(senior?{studio_subadmin:input.action==="promote"}:{}),studio_access_log:log}));
 if(result.enabled!==enabled||result.delegate!==(input.action==="promote"))throw new Error("Acesso não confirmado");
 return visible(result);
}
