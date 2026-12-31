import {createServerFn} from "@tanstack/react-start";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import {coordinate,coordinatorRequest} from "./coordinator";

export const coordinatorAccess=createServerFn({method:"POST"}).middleware([requireSupabaseAuth])
 .inputValidator((value:unknown)=>coordinatorRequest.parse(value))
 .handler(async({context,data})=>{
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const auth=supabaseAdmin.auth.admin;
  return coordinate(context.userId,data,async id=>{
   const result=await auth.getUserById(id);
   if(result.error||!result.data.user)throw new Error("Conta indisponível");
   return result.data.user;
  },async(id,enabled)=>{
   const result=await auth.updateUserById(id,{app_metadata:{studio_coordinator:enabled}});
   if(result.error||!result.data.user)throw new Error("Falha ao atualizar acesso");
   return result.data.user;
  });
 });
