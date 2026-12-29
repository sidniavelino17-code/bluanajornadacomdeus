import {createServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import type {catalogPage} from "./telegram-catalog";

type Result={page:ReturnType<typeof catalogPage>;more:boolean;error?:never}
  | {error:string;page?:never;more?:never};

export const syncCatalog=createServerFn({method:"POST"})
  .middleware([requireSupabaseAuth])
  .inputValidator((value)=>z.object({offset:z.number().int().min(0).max(2147483647)}).parse(value))
  .handler(async ({context,data}):Promise<Result>=>{
    const result=await context.supabase.functions.invoke<Result>("telegram-catalog",{body:data});
    if(result.error || !result.data){
      const status=result.error?.context?.status;
      if(status===404) return {error:"A função telegram-catalog ainda não foi publicada no projeto."};
      if(status===401 || status===403) return {error:"A função recusou a sessão. Entre novamente no BluAna."};
      return {error:"Não foi possível acessar a função telegram-catalog. Confira a publicação na Lovable."};
    }
    return result.data;
  });
