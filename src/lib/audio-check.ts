// Hash bounded slices in sequence so a large file never needs a full PCM or byte buffer.
export async function signature(file:Blob, paused:()=>boolean = ()=>false) {
  const hashes:Uint8Array[]=[];
  for(let pos=0;pos<file.size;pos+=2097152) {
    if(paused()) throw new Error("Verificação pausada.");
    const bytes=await file.slice(pos,pos+2097152).arrayBuffer();
    hashes.push(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)));
  }
  const combined=new Uint8Array(hashes.length*32);
  hashes.forEach((h,i)=>combined.set(h,i*32));
  const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",combined));
  return Array.from(digest,b=>b.toString(16).padStart(2,"0")).join("");
}

export function readable(file:File) {
  return new Promise<boolean>((resolve)=>{
    const url=URL.createObjectURL(file);
    const audio=new Audio();
    const timer=setTimeout(()=>finish(false),12000);
    function finish(ok:boolean) {
      clearTimeout(timer);
      audio.onloadeddata=null;
      audio.onerror=null;
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(url);
      resolve(ok);
    }
    audio.muted=true;
    audio.preload="auto";
    audio.onerror=()=>finish(false);
    audio.onloadeddata=()=>finish(audio.duration>0);
    audio.src=url;
  });
}

export function savedSignatures(rows: {audio_path:string|null; backing_path:string|null; chorus_path:string|null}[]) {
  const seen=new Set<string>();
  for (const row of rows) for(const path of [row.audio_path,row.backing_path,row.chorus_path]) {
    const hash=path?.match(/-([a-f0-9]{64})\.[a-z0-9]+$/)?.[1];
    if(hash)seen.add(hash);
  }
  return seen;
}
