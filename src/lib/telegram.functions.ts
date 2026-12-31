import {post} from "./telegram-post";
import {createServerFn} from "@tanstack/react-start";
import {getRequest} from "@tanstack/react-start/server";
import {z} from "zod";
import {requireSupabaseAuth} from "@/integrations/supabase/auth-middleware";
import type {CatalogItem} from "./song-cards";

type Result={page:{items:CatalogItem[];offset:number};more:boolean;pendingAudio?:boolean;live?:boolean;error?:never}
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
          z.object({pendingAudio:z.boolean().optional(),live:z.boolean().optional(),page:z.object({offset:z.number().int(),items:z.array(z.object({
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

export const importDirectAudio=createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .handler(async({context})=>{
   let reason="Não foi possível consultar a fila do bot. Tente novamente.";
   let registered=false;
   try{
   const {supabase,userId}=context;
   const authorization=getRequest().headers.get("authorization");
   if(!authorization)return {title:"",issue:"Sessão expirada. Entre novamente no BluAna."};
   const request=(action:string,id?:string)=>fetch(workerOrigin+"/catalog",{
     method:"POST",headers:{authorization,"Content-Type":"application/json"},redirect:"manual",
     signal:AbortSignal.timeout(55000),body:JSON.stringify({offset:0,action,id})
   });
   const peek=await request("peek");
   if(peek.status===401)return {title:"",issue:"Sessão expirada. Entre novamente no BluAna."};
   if(!peek.ok)throw Error();
   const raw=await peek.json() as any;
   if(raw?.error)return {title:"",issue:/sessão|conta|login/i.test(String(raw.error))?"A fila não confirmou sua conta. Entre novamente no BluAna.":reason};
   reason="A ficha enviada pelo bot tem dados incompatíveis. Confira o formato, a versão e o limite de 20 MB.";
   if(raw?.empty===true)return {title:""};
   const item=z.object({
     id:z.string().regex(/^\d+$/),unique:z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/),
     title:z.string().min(1).max(180),artist:z.string().max(100),lyrics:z.string().max(6000),
     meeting:z.string().min(1).max(60),category:z.string().max(60),part:z.enum(["V","P","B","F","PR","BR","R"]),
     size:z.number().int().positive().max(20*1024*1024),ext:z.enum(["mp3","m4a","wav","ogg","aac","opus","flac","webm"])
   }).parse(raw);
   const mime={mp3:"audio/mpeg",m4a:"audio/mp4",wav:"audio/wav",ogg:"audio/ogg",aac:"audio/aac",opus:"audio/ogg",flac:"audio/flac",webm:"audio/webm"};
   const column=item.part==="F"?"backing_path":item.part.endsWith("R")?"chorus_path":"audio_path";
   const path=userId+"/bot-"+item.unique+"."+item.ext;
   reason="Não foi possível consultar as músicas da Biblioteca.";
   const songs=()=>supabase.from("songs").select("*").eq("user_id",userId);
   const existing=await songs().eq(column,path).limit(1);
   if(existing.error)throw Error("Consulta");
   const saved=existing.data?.[0];
   if(saved){
     if(!saved.meetings.includes(item.meeting)){
       reason="Não foi possível atualizar a reunião da música.";
       const updated=await supabase.from("songs").update({meetings:[...saved.meetings,item.meeting]}).eq("id",saved.id).eq("user_id",userId).eq("updated_at",saved.updated_at).select().single();
       if(updated.error)throw Error("Reunião");
     }
   }else{
     const same=await songs().eq("title",item.title).contains("meetings",[item.meeting]);
     if(same.error)throw Error("Consulta");
     const row=same.data?.find(s=>!s[column]&&(!s.category||!item.category||s.category===item.category));
     reason="O bot não conseguiu entregar o arquivo de áudio. Confira se ele ainda está disponível no Telegram.";
     const response=await request("audio",item.id);
     if(!response.ok||!response.headers.get("content-type")?.startsWith("application/octet-stream")){
       const failure=await response.json().catch(()=>null) as {code?:string;empty?:boolean}|null;
       const messages=new Map([
         ["retry","O Telegram demorou ou limitou os pedidos. Aguarde um minuto e atualize."],
         ["file","O Telegram recusou o arquivo. Confira o envio original no bot."],
         ["metadata","Os dados do arquivo não conferem com a fila. O cadastro foi interrompido."],
         ["stream","A transferência do arquivo falhou. Tente atualizar de novo."],
         ["changed","A fila mudou em outro aparelho. Atualize novamente."],
       ]);
       reason=failure?.empty?"A fila já foi processada. Atualize a Biblioteca.":messages.get(failure?.code??"")??reason;
       return {title:"",issue:reason};
     }
     reason="O arquivo chegou incompleto. Tente sincronizar novamente.";
     const bytes=await response.arrayBuffer();
     if(bytes.byteLength!==item.size)throw Error("Tamanho");
     reason="O armazenamento da Biblioteca não aceitou o áudio. Confira o espaço e a permissão da conta.";
     const upload=await supabase.storage.from("audio").upload(path,bytes,{contentType:mime[item.ext],upsert:false});
     if(upload.error&&String((upload.error as any).statusCode)!=="409"&&!/already exists/i.test(upload.error.message))throw Error("Armazenamento");
     reason="Não foi possível salvar a ficha na Biblioteca. Tente sincronizar novamente.";
     const changes={artist:row?.artist||item.artist,lyrics:row?.lyrics||item.lyrics,category:row?.category||item.category,updated_at:new Date().toISOString()};
     const files=column==="audio_path"?{audio_path:path}:column==="backing_path"?{backing_path:path}:{chorus_path:path};
     const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(userId+"|"+item.unique+"|"+column));
     const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
     const id=[hex.slice(0,8),hex.slice(8,12),"4"+hex.slice(13,16),"8"+hex.slice(17,20),hex.slice(20,32)].join("-");
     const result=row?await supabase.from("songs").update({...changes,...files}).eq("id",row.id).eq("user_id",userId).is(column,null).eq("updated_at",row.updated_at).select().single():
       await supabase.from("songs").insert({id,...changes,...files,user_id:userId,title:item.title,meetings:[item.meeting],notes:""}).select().single();
     if(result.error||!result.data)throw Error("Cadastro");
   }
   registered=true;
   reason="Áudio salvo na Biblioteca. Falta confirmar a fila do bot. Atualize novamente.";
   const ack=await (await request("done",item.id)).json() as any;
   if(!ack?.done)throw Error("Confirmação");
   return {title:item.title};
   }catch{return {title:"",issue:reason,registered}}
 });

export const syncStudio=createServerFn({method:"POST"})
 .middleware([requireSupabaseAuth])
 .handler(async({context})=>{
   const {supabase,userId}=context;
   const authorization=getRequest().headers.get("authorization");
   if(!authorization)throw Error("Sessão expirada");
   async function call(body:object){
     const res=await fetch(workerOrigin+"/catalog",{method:"POST",redirect:"manual",signal:AbortSignal.timeout(18000),
       headers:{authorization:authorization!,"Content-Type":"application/json"},body:JSON.stringify({offset:0,...body})});
     if(!res.ok)throw Error("Painel indisponível");
     return res.json();
   }
   const {data,error,count}=await supabase.from("songs")
     .select("id,title,artist,category,meetings,lyrics,audio_path,backing_path,chorus_path,updated_at",{count:"exact"})
     .eq("user_id",userId).order("updated_at",{ascending:false}).limit(300);
   if(error||!data)throw Error("Falha na leitura da biblioteca");
   const tracks=data.map(s=>({id:s.id,artist:s.artist?.slice(0,60)||"",version:s.updated_at,title:s.title.slice(0,110),category:s.category,meetings:s.meetings,
     lyrics:!!s.lyrics,parts:[s.audio_path?"Principal":"",s.chorus_path?"Refrão":"",s.backing_path?"F":""].filter(Boolean)}));
   const key=JSON.stringify(["edit1",count,data[0]?.updated_at,data.length]);
   const library={tracks,total:count??tracks.length,key,silent:tracks.filter(t=>!t.parts.length).length,incomplete:tracks.filter(t=>t.parts.length<3).length};
   while(JSON.stringify(library).length>87000)tracks.pop();
   const {plan,edit}=z.object({edit:z.object({
     id:z.string().uuid(),request:z.string().regex(/^\d+$/),version:z.string().min(1).max(60),
     title:z.string().trim().min(1).max(180).optional(),category:z.string().min(1).max(60).optional(),
     meetings:z.array(z.string().min(1).max(60)).min(1).max(25).optional()
   }).nullish(),plan:z.object({meeting:z.string().min(1).max(60),id:z.string().regex(/^\d+$/),ids:z.array(z.string().uuid()).min(1).max(12)}).nullable()}).parse(await call({action:"studio",library}));
   if(edit){
     const row=data.find(t=>t.id===edit.id);
     const patch=edit.title?{title:edit.title}:edit.meetings&&edit.category?{category:edit.category,meetings:edit.meetings}:null;
     let success=false;
     if(row&&patch){
       const same=edit.title?row.title===edit.title:row.category===edit.category&&JSON.stringify(row.meetings)===JSON.stringify(edit.meetings);
       if(same)success=true;
       else if(row.updated_at===edit.version){
         const result=await supabase.from("songs").update({...patch,updated_at:new Date().toISOString()})
           .eq("id",edit.id).eq("user_id",userId).eq("updated_at",edit.version).select("id").maybeSingle();
         if(result.error)throw Error("Falha ao editar a música");
         success=!!result.data;
       }
     }
     z.object({done:z.literal(true)}).parse(await call({action:"edited",id:edit.request,count:success?1:0}));
     return {applied:false,count:0,edited:success?"saved":"conflict"};
   }
   if(!plan)return {applied:false,count:0,edited:""};
   const existing=await supabase.from("setlist_items").select("song_id,position").eq("meeting_id",plan.meeting).eq("user_id",userId);
   if(existing.error||!existing.data)throw Error("Falha na consulta ao roteiro");
   const used=new Set(existing.data.map(row=>row.song_id));
   const start=existing.data.reduce((n,row)=>Math.max(n,row.position+1),0);
   const ids=[...new Set(plan.ids)].filter(id=>!used.has(id)&&tracks.some(t=>t.id===id&&t.meetings.includes(plan.meeting)&&t.parts.length));
   if(ids.length){
     const rows=await Promise.all(ids.map(async(song_id,i)=>{
       const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode([userId,plan.id,plan.meeting,song_id].join("|")));
       const h=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
       const id=[h.slice(0,8),h.slice(8,12),"4"+h.slice(13,16),"8"+h.slice(17,20),h.slice(20,32)].join("-");
       return {id,user_id:userId,meeting_id:plan.meeting,song_id,position:start+i};
     }));
     const result=await supabase.from("setlist_items").insert(rows);
     if(result.error)throw Error("Falha ao adicionar ao roteiro");
   }
   const receipt=await call({action:"applied",id:plan.id,count:ids.length});
   z.object({done:z.literal(true)}).parse(receipt);
   return {applied:true,count:ids.length,edited:""};
 });
