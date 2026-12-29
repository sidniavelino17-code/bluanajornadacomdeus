import {allowed} from "./audio-inbox";

export function post(link:string) {
  const id=/^https:\/\/t\.me\/cancoesiurd\/([1-9]\d{0,12})\/?(?:\?single)?$/i.exec(link.trim())?.[1];
  return id ? "https://t.me/cancoesIURD/"+id : "";
}

const limit=128*1024*1024;
const types:Record<string,string>={mp3:"audio/mpeg",wav:"audio/wav",m4a:"audio/mp4",aac:"audio/aac",ogg:"audio/ogg",flac:"audio/flac",webm:"audio/webm",opus:"audio/ogg"};

export async function unpack(file:File) {
  if(file.size>limit) throw Error("Escolha um ZIP de até 128 MB.");
  const {default:Zip}=await import("jszip");
  const zip=await Zip.loadAsync(file);
  const result:File[]=[];
  let remaining=limit;
  for(const entry of Object.values(zip.files)) {
    const name=entry.name.split("/").pop()!;
    if(entry.dir || entry.name.startsWith("__MACOSX/") || name.startsWith(".") || !allowed({name,type:"",size:1},128)) continue;
    if(result.length>=100) throw Error("Divida o pacote em até 100 áudios por ZIP.");
    const parts:BlobPart[]=[];
    await new Promise<void>((resolve,reject)=>{
      const stream=entry.internalStream("uint8array");
      stream.on("data",chunk=>{
        remaining-=chunk.length;
        if(remaining<0) {
          stream.pause();
          reject(Error("Os áudios extraídos ultrapassam 128 MB."));
        } else parts.push(new Uint8Array(chunk));
      });
      stream.on("error",reject);
      stream.on("end",()=>resolve());
      stream.resume();
    });
    if(parts.length) result.push(new File(parts,name,{type:types[name.split(".").pop()!.toLowerCase()]}));
  }
  return result;
}
