import { audioTitle } from "./audio-inbox";
import { key, options, suggest, type Draft, type Destination } from "./audio-batch";
import { PURPOSES, getMeeting } from "./meetings";

export function coded(title:string) {
  return /^(?:(?:aud|audio|ptt|track|file|music|telegram|msg)[ _.-]*)?[-\d _().]+(?:wa\d+)?$|^[a-f\d-]{20,}$/i.test(key(title));
}

// ID3v2.2/3/4. Limite a leitura mesmo em lotes grandes.
export function id3(bytes:Uint8Array):string {
  const ascii=(i:number,n:number)=>String.fromCharCode(...bytes.subarray(i,i+n));
  const v=bytes[3]!;
  if(ascii(0,3)!=="ID3" || ![2,3,4].includes(v) || (bytes[5]! & 0xc0)) return "";
  function number(i:number,n:number,base:number) {
    return bytes.subarray(i,i+n).reduce((a,b)=>a*base+b,0);
  }
  const end=Math.min(bytes.length,10+number(6,4,128));
  const header=v===2?6:10;
  for(let i=10;i+header<=end;){
    const tag=ascii(i,v===2?3:4);
    const size=v===2?number(i+3,3,256):number(i+4,4,v===4?128:256);
    i+=header;
    if(!size || i+size>end) break;
    if(tag==="TT2" || tag==="TIT2"){
      const encoding=["windows-1252","utf-16le","utf-16be","utf-8"][bytes[i]!];
      if(!encoding || size>4096) return "";
      const data=bytes.subarray(i+1,i+size);
      const decoder=new TextDecoder(data[0]===254 && data[1]===255?"utf-16be":encoding);
      return decoder.decode(data).split("\0")[0]!.trim().slice(0,180);
    }
    i+=size;
  }
  return "";
}
export async function readTitle(file:File) {
  try {
    const title=id3(new Uint8Array(await file.slice(0,512*1024).arrayBuffer()));
    if(title && !coded(title)) return title;
    const tail=new TextDecoder("windows-1252").decode(await file.slice(-128).arrayBuffer());
    const old=tail.startsWith("TAG")?tail.slice(3,33).split("\0")[0]!.trim():"";
    if(old && !coded(old)) return old;
  } catch { /* Permitir prévia e edição manual. */ }
  return "";
}

const purposes:[RegExp,string][]=[
  [/\bsanta ceia\b/,"ceia"], [/\b(busca|espirito santo)\b/,"busca-espirito"],
  [/\b(guerra|libertacao|batalha espiritual)\b/,"guerra"],
  [/\b(adoracao|adorar)\b/,"adoracao"], [/\b(louvor|celebracao|louvores)\b/,"louvor"],
  [/\b(ofertas?|dizimos?|primicias)\b/,"ofertas"], [/\b(apelo|entrega)\b/,"apelo"],
  [/\b(encerramento|despedida)\b/,"encerramento"],
  [/\b(fundos?|instrumental|playback|pb)\b/,"fundos"], [/\boracao\b/,"oracao"],
];
const themes:[RegExp,string][]=[
  [/\bprosperidade\b/,"prosperidade"], [/\bcura\b/,"corrente-70"],
  [/\b(fortalecimento espiritual|estudo da palavra)\b/,"estudo-palavra"],
  [/\bterapia do amor\b/,"terapia-amor"], [/\blibertacao\b/,"ponto-luz"],
  [/\bcasos impossiveis\b/,"jejum-coletivo"], [/\bencontro com deus\b/,"reuniao-familia"],
  [/\bfju\b/,"fju"], [/\breuniao especial\b/,"especiais"],
];
export type Preference = Destination & Pick<Draft,"variant"> & {cue:string};
export function cue(name:string) {
  const text=key(audioTitle(name));
  return purposes.find(([pattern])=>pattern.test(text))?.[1] || "";
}
export function smart(name:string,common:Destination,last:Destination,history:Preference[]) {
  const text=key(audioTitle(name));
  const purpose=cue(name);
  const learned=purpose && history.find(p=>p?.cue===purpose && getMeeting(p.meeting));
  const matches=themes.filter(([pattern])=>pattern.test(text));
  const hint=matches.length===1 ? matches[0]![1] : "";
  const fallback=learned || (hint ? {meeting:hint,category:""} : last);
  const draft=suggest(name,common,{meeting:fallback.meeting,category:""});
  const available=draft.meeting?options(draft.meeting):PURPOSES;
  if(!draft.category && !draft.review){
    const preferred=learned && learned.meeting===draft.meeting ? learned.category : "";
    draft.category=[preferred,purpose,common.meeting || last.meeting!==draft.meeting?"":last.category]
      .find(id=>available.some(c=>c.id===id)) || "";
  }
  if(draft.variant==="voz" && !/\b(voz|cantado)\b/.test(text)){
    if(/\b(fundos?|instrumental|playback|pb)\b/.test(text)) draft.variant="fundo";
    else if(learned && ["voz","fundo","refrao"].includes(learned.variant)) draft.variant=learned.variant;
  }
  if(coded(draft.title)) draft.title="";
  return draft;
}
