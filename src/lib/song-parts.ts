export const parts={P:"Piano",PR:"Refrão piano",R:"Refrão",F:"Fundo",B:"Bateria",BR:"Refrão bateria",V:"Voz"};
export type Part=keyof typeof parts;
export function normalize(s:string){
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim().toLowerCase();
}
export function identify(raw:string,caption=""){
  const name=raw.replace(/\.(mp3|wav|m4a|flac|ogg|opus|aac|webm)$/i,"").replace(/_/g," ").trim();
  const match=name.match(/(?:\s*[\[(]|\s+[-–—]\s*)(PR|RP|BR|RB|P|B|R|F|V|piano|bateria|fundo|voz|refr[aã]o(?: (?:com )?(?:piano|bateria))?)[\])]?\s*$/i);
  const tag=normalize(match?.[1] || caption.trim().split("\n")[0] || "");
  const aliases=new Map<string,Part>([["p","P"],["piano","P"],["b","B"],["bateria","B"],["r","R"],["refrao","R"],["f","F"],["fundo","F"],["pr","PR"],["rp","PR"],["refrao piano","PR"],["refrao com piano","PR"],["br","BR"],["rb","BR"],["refrao bateria","BR"],["refrao com bateria","BR"],["v","V"],["voz","V"]]);
  const title=(match?name.slice(0,match.index):name).replace(/\s*[🎵🎶]+\s*$/u,"").trim() || name;
  return {title,part:aliases.get(tag),id:normalize(title)};
}
