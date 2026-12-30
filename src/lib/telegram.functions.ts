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
   const {supabase,userId}=context;
   const authorization=getRequest().headers.get("authorization");
   if(!authorization)throw Error("Sessão expirada.");
   const request=(action:string,id?:string)=>fetch(workerOrigin+"/catalog",{
     method:"POST",headers:{authorization,"Content-Type":"application/json"},redirect:"manual",
     signal:AbortSignal.timeout(55000),body:JSON.stringify({offset:0,action,id})
   });
   const raw=await (await request("peek")).json() as any;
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
   const songs=()=>supabase.from("songs").select("*").eq("user_id",userId);
   const existing=await songs().eq(column,path).limit(1);
   if(existing.error)throw Error("Consulta");
   const saved=existing.data?.[0];
   if(saved){
     if(!saved.meetings.includes(item.meeting)){
       const updated=await supabase.from("songs").update({meetings:[...saved.meetings,item.meeting]}).eq("id",saved.id).eq("user_id",userId).eq("updated_at",saved.updated_at).select().single();
       if(updated.error)throw Error("Reunião");
     }
   }else{
     const same=await songs().eq("title",item.title).contains("meetings",[item.meeting]);
     if(same.error)throw Error("Consulta");
     const row=same.data?.find(s=>!s[column]&&(!s.category||!item.category||s.category===item.category));
     const response=await request("audio",item.id);
     if(!response.ok||!response.headers.get("content-type")?.startsWith("application/octet-stream"))throw Error("Áudio");
     const bytes=await response.arrayBuffer();
     if(bytes.byteLength!==item.size)throw Error("Tamanho");
     const upload=await supabase.storage.from("audio").upload(path,bytes,{contentType:mime[item.ext],upsert:false});
     if(upload.error&&String((upload.error as any).statusCode)!=="409"&&!/already exists/i.test(upload.error.message))throw Error("Armazenamento");
     const changes={artist:row?.artist||item.artist,lyrics:row?.lyrics||item.lyrics,category:row?.category||item.category,updated_at:new Date().toISOString()};
     const files=column==="audio_path"?{audio_path:path}:column==="backing_path"?{backing_path:path}:{chorus_path:path};
     const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(userId+"|"+item.unique+"|"+column));
     const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
     const id=[hex.slice(0,8),hex.slice(8,12),"4"+hex.slice(13,16),"8"+hex.slice(17,20),hex.slice(20,32)].join("-");
     const result=row?await supabase.from("songs").update({...changes,...files}).eq("id",row.id).eq("user_id",userId).is(column,null).eq("updated_at",row.updated_at).select().single():
       await supabase.from("songs").insert({id,...changes,...files,user_id:userId,title:item.title,meetings:[item.meeting],notes:""}).select().single();
     if(result.error||!result.data)throw Error("Cadastro");
   }
   const ack=await (await request("done",item.id)).json() as any;
   if(!ack?.done)throw Error("Confirmação");
   return {title:item.title};
 });
