export const PART = 6 * 1024 * 1024;
type Transfer = {
  file: File; user: string; id: string; bucket: string; signature: string;
  base: string; headers: () => Promise<Record<string,string>>;
  fallback: () => Promise<string>; progress: (bytes:number)=>void;
  paused: ()=>boolean;
};
type Checkpoint = { path:string; url:string; signature:string; created:number };

function offset(response:Response, size:number) {
  const raw = response.headers.get("Upload-Offset");
  if (!raw || !/^\d+$/.test(raw) || Number(raw)>size) {
    throw new Error("O servidor não confirmou a posição do envio. Tente novamente.");
  }
  return Number(raw);
}

export function checkpointKey(user:string, id:string) {
  return "bluana:upload:1:"+user+":"+id;
}

export async function transfer(t:Transfer):Promise<string> {
  pause();
  async function ordinary() {
    const path=await t.fallback();
    try { localStorage.removeItem(checkpointKey(t.user,t.id)); } catch { /* optional */ }
    t.progress(t.file.size);
    return path;
  }
  if (!t.base) return ordinary();
  const endpoint = new URL(t.base.replace(/\/+$/,"")+"/storage/v1/upload/resumable");
  const key = checkpointKey(t.user,t.id);
  const {file}=t;
  function pause() {
    if(t.paused()) throw new Error("Envio pausado. Toque em Verificar e enviar para continuar.");
  }
  function safeUrl(value:string) {
    const url = new URL(value,endpoint);
    if (url.origin!==endpoint.origin || !url.pathname.startsWith(endpoint.pathname+"/") || url.username || url.password)
      throw new Error("Endereço de retomada inválido.");
    return url.href;
  }
  async function request(url:string, method:string, extra:Record<string,string>={}, body?:Blob) {
    pause();
    const auth = await t.headers();
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),120000);
    try {
      return await fetch(url,{method,body:body??null,redirect:"error",signal:controller.signal,
        headers:{...auth,"Tus-Resumable":"1.0.0",...extra}});
    } catch {
      throw new Error("Conexão interrompida. Tente continuar quando a rede voltar.");
    } finally {clearTimeout(timer);}
  }
  let state:Checkpoint|undefined;
  try {
    const saved:Checkpoint|null = JSON.parse(localStorage.getItem(key)??"null");
    if(saved && saved.signature===t.signature && saved.path.startsWith(t.user+"/") &&
       Date.now()-saved.created<86400000) state={...saved,url:safeUrl(saved.url)};
  } catch { /* Never send credentials to an invalid persisted URL. */ }
  let sent=0;
  if (state) {
    const head=await request(state.url,"HEAD");
    if ([404,410].includes(head.status)) state=undefined;
    else if (!head.ok) throw new Error("Não foi possível consultar o envio. Confira a sessão e tente novamente.");
    else sent=offset(head,file.size);
  }
  if (!state) {
    const ext=file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,6)||"mp3";
    const path=t.user+"/"+crypto.randomUUID()+"-"+t.signature+"."+ext;
    const meta={bucketName:t.bucket,objectName:path,contentType:file.type||"audio/mpeg",cacheControl:"3600"};
    const response=await request(endpoint.href,"POST",{
      "Upload-Length":String(file.size),
      "Upload-Metadata":Object.entries(meta).map(([k,v])=>k+" "+btoa(v)).join(","),
    });
    if ([404,405,501].includes(response.status)) return ordinary();
    const location=response.headers.get("Location");
    if (!response.ok || !location) throw new Error("Não foi possível iniciar o envio em partes. Confira o acesso e o tamanho do áudio.");
    state={path,signature:t.signature,url:safeUrl(location),created:Date.now()};
    try {localStorage.setItem(key,JSON.stringify(state));} catch { /* continue in this tab */ }
  }
  t.progress(sent);
  while(sent<file.size) {
    const end=Math.min(file.size,sent+PART);
    const response=await request(state.url,"PATCH",{
      "Content-Type":"application/offset+octet-stream","Upload-Offset":String(sent),
    },file.slice(sent,end));
    if(!response.ok) throw new Error("Envio interrompido. Tente continuar pela caixa de entrada.");
    const next=offset(response,file.size);
    if(next<=sent || next>end) throw new Error("Posição inesperada do envio. Confira a conexão.");
    sent=next;
    t.progress(sent);
  }
  try {localStorage.removeItem(key);} catch { /* optional storage */ }
  return state.path;
}
