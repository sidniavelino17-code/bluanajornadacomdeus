import {post} from "./telegram-post";
import {createServerFn} from "@tanstack/react-start";
import {getRequest} from "@tanstack/react-start/server";
import {z} from "zod";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import type {CatalogItem} from "./song-cards";

type Result={page:{items:CatalogItem[];offset:number};more:boolean;live?:boolean;error?:never}
  | {error:string;page?:never;more?:never};

// Preencher apenas com a origem verificada do Worker do proprietário.
const workerOrigin:string="https://bluana-catalogo.sidniavelino17.workers.dev";

export const syncCatalog=createServerFn({method:"POST"})
  .middleware([requireSupabaseAuth])
  .inputValidator((value)=>z.object({enable:z.boolean().optional(),liveOffset:z.number().int().nonnegative().optional(),offset:z.number().int().min(0).max(2147483647)}).parse(value))
  .handler(async ({context,data}):Promise<Result>=>{
    if(workerOrigin){
      if(!/^https:\/\/bluana-catalogo\.[a-z0-9-]+\.workers\.dev$/.test(workerOrigin))
        return {error:"Endereço do servidor do catálogo inválido."};
      const authorization=getRequest().headers.get("authorization");
      const apikey=process.env.SUPABASE_PUBLISHABLE_KEY;
      if(!authorization || !apikey) return {error:"Entre novamente no BluAna."};
      try {
        const response=await fetch(workerOrigin+"/catalog",{
          method:"POST",headers:{authorization,apikey,"Content-Type":"application/json"},
          body:JSON.stringify(data),redirect:"error",signal:AbortSignal.timeout(24000),
        });
        if(response.status===401) return {error:"Entre novamente no BluAna."};
        if(!response.ok) throw Error();
        return z.union([
          z.object({error:z.string()}),
          z.object({live:z.boolean().optional(),page:z.object({offset:z.number().int(),items:z.array(z.object({
            title:z.string().max(180),artist:z.string().max(100).optional(),lyrics:z.string().max(6000).optional(),meeting:z.string().max(60).optional(),category:z.string().max(60).optional(),part:z.enum(["P","R","PR","F","B","BR","V"]).optional(),link:z.string().refine(value=>value==="" || post(value)===value)
          })).max(100)}),more:z.boolean()})
        ]).parse(await response.json());
      } catch {return {error:"Não foi possível consultar o servidor do catálogo."};}
    }
    const result=await context.supabase.functions.invoke<Result>("telegram-catalog",{body:data});
    if(result.error || !result.data){
      const status=result.error?.context?.status;
      if(status===404) return {error:"A função telegram-catalog ainda não foi publicada no projeto."};
      if(status===401 || status===403) return {error:"A função recusou a sessão. Entre novamente no BluAna."};
      return {error:"Não foi possível acessar a função telegram-catalog. Confira a publicação na Lovable."};
    }
    return result.data;
  });
