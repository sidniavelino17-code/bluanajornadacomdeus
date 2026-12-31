import {z} from "zod";
import {mayPublish} from "./studio-policy";

export const coordinatorRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("self")}).strict(),
 z.object({action:z.literal("check"),id:z.string().uuid()}).strict(),
 z.object({action:z.literal("grant"),id:z.string().uuid()}).strict(),
 z.object({action:z.literal("revoke"),id:z.string().uuid()}).strict(),
]);
type Account={id:string;app_metadata:Record<string,unknown>};
export async function coordinate(actor:string,input:z.infer<typeof coordinatorRequest>,
 read:(id:string)=>Promise<Account>,write:(id:string,enabled:boolean)=>Promise<Account>){
 const current=await read(actor);
 const admin=mayPublish(current.app_metadata);
 if(input.action==="self")return {id:actor,enabled:admin||current.app_metadata?.studio_coordinator===true};
 if(!admin||input.id.toLowerCase()===actor.toLowerCase())throw new Error("Acesso restrito");
 const target=await read(input.id);
 if(mayPublish(target.app_metadata))throw new Error("Conta administrativa");
 const enabled=target.app_metadata?.studio_coordinator===true;
 if(input.action==="check"||enabled===(input.action==="grant"))return {id:target.id,enabled};
 const updated=await write(target.id,input.action==="grant");
 return {id:target.id,enabled:updated.app_metadata?.studio_coordinator===true};
}
