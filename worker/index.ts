import {catalogPage,type Update} from "./catalog.ts";

const reply=(value:unknown)=>Response.json(value,{headers:{"Cache-Control":"no-store"}});
const fail=(error:string)=>reply({error});

type Env = {BLUANA_OWNER_ID?:string; TELEGRAM_OWNER_ID?:string; TELEGRAM_BOT_TOKEN?:string};
export default {
 async fetch(req:Request,env:Env){
  const path=new URL(req.url).pathname;
  if(path==="/health" && req.method==="GET") return reply({service:"bluana-catalogo",version:1,authRevision:3});
  if(path!=="/catalog") return new Response(null,{status:404});
  if(req.method!=="POST") return new Response(null,{status:405});
  const authorization=req.headers.get("Authorization");
  if(!authorization?.startsWith("Bearer ")) return new Response(null,{status:401});
  const account=env.BLUANA_OWNER_ID?.trim();
  if(!account) return fail("BLUANA_OWNER_ID ausente nos segredos deste projeto.");
  try {
    const auth=await fetch("https://bluanajornadacomdeus.lovable.app/api/catalog-session",{
      method:"POST",headers:{authorization,accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(10000)
    });
    if(auth.status===401) return fail("Sessão inválida. Entre novamente no BluAna.");
    if(auth.status===404 || auth.status===405 || !auth.headers.get("content-type")?.includes("application/json"))
      return fail("A rota de sessão do catálogo ainda não está disponível. Confira a publicação do BluAna.");
    if(!auth.ok) return fail("O BluAna não conseguiu validar a sessão. Tente novamente.");
    const user=await auth.json() as {id?:string};
    if(!user.id || user.id!==account) return fail("Conta diferente de BLUANA_OWNER_ID. Confira o ID em Configuração privada.");
  } catch {return fail("A Cloudflare não alcançou o servidor do BluAna para validar a sessão.");}
  const owner=env.TELEGRAM_OWNER_ID?.trim();
  const token=env.TELEGRAM_BOT_TOKEN?.trim();
  if(!owner || !/^[1-9]\d+$/.test(owner)) return fail("Revise TELEGRAM_OWNER_ID. Use apenas os números do seu ID pessoal.");
  if(!token) return fail("TELEGRAM_BOT_TOKEN ausente nos segredos deste projeto.");
  const input=await req.json().catch(()=>null) as {offset?:number}|null;
  const offset=input?.offset;
  if(typeof offset!=="number" || !Number.isInteger(offset) || offset<0 || offset>2147483647) return fail("Posição de sincronização inválida.");
  try {
    const response=await fetch("https://api.telegram.org/bot"+token+"/getUpdates",{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({offset,limit:100,timeout:0,allowed_updates:["message"]}),
    });
    if(response.status===409) return fail("Bot ocupado. Use um bot exclusivo sem webhook.");
    if([401,404].includes(response.status)) return fail("Telegram recusou a consulta. Confira TELEGRAM_BOT_TOKEN nos segredos.");
    if(!response.ok) throw Error();
    const body=await response.json() as {ok:boolean;result:Update[]};
    if(!body.ok || !Array.isArray(body.result)) throw Error();
    return reply({page:catalogPage(body.result,owner),more:body.result.length===100});
  } catch {return fail("Falha ao consultar o Telegram. Tente novamente.");}
 }
};
