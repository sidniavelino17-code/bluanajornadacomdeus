import {createServerFn} from "@tanstack/react-start";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import {coordinate,coordinatorRequest,directory} from "./coordinator";

export const coordinatorAccess=createServerFn({method:"POST"}).middleware([requireSupabaseAuth])
 .inputValidator((value:unknown)=>coordinatorRequest.parse(value))
 .handler(async({context,data})=>{
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const auth=supabaseAdmin.auth.admin;
  return coordinate(context.userId,data,async id=>{
   const result=await auth.getUserById(id);
   if(result.error||!result.data.user)throw new Error("Conta indisponível");
   return result.data.user;
  },async(id,patch)=>{
   const result=await auth.updateUserById(id,{app_metadata:patch});
   if(result.error||!result.data.user)throw new Error("Falha ao atualizar acesso");
   return result.data.user;
  });
 });

export const approvalList=createServerFn({method:"POST"}).middleware([requireSupabaseAuth])
 .handler(async({context})=>{
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const auth=supabaseAdmin.auth.admin;
  const {data,error}=await auth.getUserById(context.userId);
  if(error||!data.user)throw new Error("Conta indisponível");
  let last=false;
  return directory(data.user,async page=>{
   if(last)return [];
   const result=await auth.listUsers({page,perPage:200});
   if(result.error)throw new Error("Lista indisponível");
   last=result.data.users.length<200;
   return result.data.users;
  });
 });
