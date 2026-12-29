import {catalogPage,type Update} from "./catalog.ts";

const reply=(value:unknown)=>Response.json(value,{headers:{"Cache-Control":"no-store"}});
const fail=(error:string)=>reply({error});

Deno.serve(async req=>{
  if(req.method!=="POST") return new Response(null,{status:405});
  const authorization=req.headers.get("Authorization");
  if(!authorization?.startsWith("Bearer ")) return new Response(null,{status:401});
  const url=Deno.env.get("SUPABASE_URL");
  const key=Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if(!url || !key) return fail("O serviço de autenticação da função está indisponível.");
  try {
    const auth=await fetch(url+"/auth/v1/user",{headers:{authorization,apikey:key},redirect:"error",signal:AbortSignal.timeout(8000)});
    if(!auth.ok) return fail("Sessão inválida. Entre novamente no BluAna.");
    const user=await auth.json();
    const account=Deno.env.get("BLUANA_OWNER_ID")?.trim();
    if(!account) return fail("BLUANA_OWNER_ID ausente nos segredos deste projeto.");
    if(!user.id || user.id!==account) return fail("Conta diferente de BLUANA_OWNER_ID. Confira o ID em Configuração privada.");
  } catch {return fail("Falha ao confirmar a conta do BluAna. Tente novamente.");}
  const owner=Deno.env.get("TELEGRAM_OWNER_ID")?.trim();
  const token=Deno.env.get("TELEGRAM_BOT_TOKEN")?.trim();
  if(!owner || !/^[1-9]\d+$/.test(owner)) return fail("Revise TELEGRAM_OWNER_ID. Use apenas os números do seu ID pessoal.");
  if(!token) return fail("TELEGRAM_BOT_TOKEN ausente nos segredos deste projeto.");
  const input=await req.json().catch(()=>null);
  const offset=input?.offset;
  if(!Number.isInteger(offset) || offset<0 || offset>2147483647) return fail("Posição de sincronização inválida.");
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
});
