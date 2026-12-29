import {createServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import {catalogPage,type Update} from "./telegram-catalog";

export const syncCatalog=createServerFn({method:"POST"})
  .middleware([requireSupabaseAuth])
  .inputValidator((value)=>z.object({offset:z.number().int().min(0).max(2147483647)}).parse(value))
  .handler(async ({context,data})=>{
    const token=process.env.TELEGRAM_BOT_TOKEN?.trim();
    const owner=process.env.TELEGRAM_OWNER_ID?.trim();
    if(!token || !owner || !/^[1-9]\d+$/.test(owner) || context.userId!==process.env.BLUANA_OWNER_ID?.trim()){
      return {error:"Bot indisponível para esta conta. Confira a configuração privada do servidor."} as const;
    }
    try {
      const response=await fetch("https://api.telegram.org/bot"+token+"/getUpdates",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(12000),
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({offset:data.offset,limit:100,timeout:0,allowed_updates:["message"]}),
      });
      if(response.status===409) return {error:"Bot ocupado. Use um bot exclusivo sem webhook."} as const;
      if(!response.ok) throw Error();
      const body=await response.json() as {ok:boolean;result:Update[]};
      if(!body.ok || !Array.isArray(body.result)) throw Error();
      return {page:catalogPage(body.result,owner),more:body.result.length===100};
    } catch {
      return {error:"Não foi possível consultar o Telegram. Verifique a conexão e a configuração do bot."} as const;
    }
  });
