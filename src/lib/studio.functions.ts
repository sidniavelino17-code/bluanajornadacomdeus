import {createServerFn} from "@tanstack/react-start";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import {card} from "./studio";
import {z} from "zod";

const official=z.array(card).max(1000);
const path="studio-official/catalog-v1.json";
export const catalogRequest=createServerFn({method:"POST"}).middleware([requireSupabaseAuth])
.inputValidator((v:unknown)=>z.object({change:z.object({item:card,remove:z.boolean(),revision:z.string()}).optional()}).parse(v))
.handler(async({context,data})=>{
 const admin=context.claims.app_metadata?.studio_admin===true;
 if(data.change&&!admin)throw new Error("Acesso restrito");
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const bucket=supabaseAdmin.storage.from("audio");
 const list=await bucket.list("studio-official",{search:"catalog-v1.json"});
 if(list.error)throw list.error;
 let items:z.infer<typeof official>=[];
 const exists=list.data.some(x=>x.name==="catalog-v1.json");
 let revision="";
 if(exists){
   const result=await bucket.download(path);
   if(result.error)throw result.error;
   const content=JSON.parse(await result.data.text());
   items=official.parse(content.items);
   revision=String(content.revision);
 }
 if(data.change){
   if(data.change.revision!==revision)throw new Error("Recarregue o acervo oficial antes de editar");
   const {item,remove}=data.change;
   if(!item.title.trim()||item.media.length)throw new Error("Publique somente texto");
   items=items.filter(x=>x.id!==item.id);
   if(!remove)items.unshift(item);
   official.parse(items);
   revision=crypto.randomUUID();
   const blob=new Blob([JSON.stringify({items,revision})],{type:"application/json"});
   if(blob.size>4000000)throw new Error("Acervo muito grande");
   const result=await bucket.upload(path,blob,{upsert:true,contentType:"application/json",cacheControl:"0"});
   if(result.error)throw result.error;
 }
 return {items,admin,revision};
});
