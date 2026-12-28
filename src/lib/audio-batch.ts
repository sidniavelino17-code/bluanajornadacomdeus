import { audioTitle, type Entry } from "./audio-inbox";
import { categoriesFor, getMeeting, MEETINGS } from "./meetings";
import type { Variant } from "./library";

export type Destination = { meeting: string; category: string };
export type Draft = Destination & { title: string; variant: Variant; skip: boolean; review?: string };
export type Track = Draft & { entry: Entry };
export type Group = Destination & { title: string; tracks: Track[] };

export function key(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/\s+/g," ");
}

export function options(id: string) {
  const meeting = getMeeting(id);
  return meeting ? categoriesFor(meeting) : [];
}

export function destination(raw: string | null): Destination {
  try {
    const saved = JSON.parse(raw ?? "null");
    const meeting = getMeeting(saved?.meeting);
    if (meeting) return {meeting: meeting.id, category: options(meeting.id).find(c=>c.id===saved.category)?.id ?? ""};
  } catch { /* Ignore old local preferences. */ }
  return {meeting:"", category:""};
}

const labels = new Map(Object.entries({
  abertura:"inicio", inicio:"inicio", "inicio da reuniao":"inicio", oferta:"primicias",
  ofertas:"primicias", primicias:"primicias", "primicias/oferta":"primicias",
  busca:"busca", "pos busca":"pos-busca", "pos-busca":"pos-busca",
  agitacao:"fju-agitacao", corinhos:"corinhos", clamor:"clamor", antes:"antes",
  "antes da reuniao":"antes", "pre reuniao":"antes", "pre-reuniao":"antes",
  familia:"familia", "oracao de entrega":"entrega", "oracao milagre":"milagre", "fogueira santa":"fogueira-santa",
  "oracao pos palestra":"pos-palestra", "oracao pela familia/ casais":"familia-casais",
  "clamor/inicio":"inicio",
}));
const versions = new Map<string,Variant>([
  ...["instrumental","fundo de oracao","fundo instrumental","playback","play back","pb","sem voz","fundo"]
    .map(tag=>[tag,"fundo"] as const),
  ["refrao","refrao"], ["somente refrao","refrao"], ["so refrao","refrao"],
  ["voz","voz"], ["com voz","voz"], ["cantado","voz"], ["versao cantada","voz"],
]);

const meetings = new Map<string,string>();
for (const m of MEETINGS) {
  meetings.set(key(m.name),m.id);
  if (m.kind === "fju") continue;
  const day = key(m.day);
  for (const tag of [day,day.replace("-"," "),day.replace("-feira",""),day.slice(0,3)]) {
    meetings.set(tag,m.id);
  }
}
for (const [i,day] of ["seg","ter","qua","qui","sex"].entries()) {
  const id = meetings.get(day)!;
  for (const suffix of ["a","ª","º"]) {
    const short = String(i+2)+suffix;
    for (const tag of [short,short+" feira",short+"-feira"]) meetings.set(tag,id);
  }
}
meetings.set("fju","fju");
meetings.set("encontro jovem","fju");
meetings.set("tda","terapia-amor");

function tagKey(value:string) {
  return key(value).replace(/^#/,"").replace(/\.$/,"");
}

// Only remove known metadata. Keep free text and qualifiers like "(Ao vivo)".
export function suggest(name: string, common: Destination, remembered: Destination): Draft {
  const original = audioTitle(name);
  const days = new Set<string>();
  const stages = new Set<string>();
  const kinds = new Set<Variant>();
  function consume(part:string) {
    const tag = tagKey(part);
    const day = meetings.get(tag);
    const stage = labels.get(tag);
    const version = versions.get(tag);
    if (day) days.add(day);
    else if (stage) stages.add(stage);
    else if (version) kinds.add(version);
    else return false;
    return true;
  }
  const raw = name.replace(/\.[^.]+$/, "") || original;
  const split = raw.replace(/_feira(?=[_\s-]|$)/i," feira").split("_");
  const first = tagKey(split[0] ?? "");
  const prefix = meetings.has(first) && split.length>1;
  const tagged:string[]=[];
  if (prefix) {
    tagged.push(split.shift()!);
    if (split.length>1 && labels.has(tagKey(split[0]!))) tagged.push(split.shift()!);
  }
  const last = tagKey(split.at(-1) ?? "");
  const suffix = split.length>1 && versions.has(last) && (prefix || ["pb","playback","instrumental","refrao"].includes(last))
    ? split.pop() : "";
  const source = [...tagged,split.join(" "),suffix].filter(Boolean).join(" - ")
    .replace(/(?:^|\s+)(?:https?:\/\/)?(?:t\.me\/|@)cancoesiurd(?=\s|$)/gi," ")
    .replace(/^\s*[🎵🎶🎧]+\s*/u,"")
    .replace(/\s+\(\d{1,3}\)\s*$/,"")
    .trim().replace(/^-\s+|\s+-$/g,"");
  const marked = source.replace(/\bentrega\s*\(fogueira santa\)/gi,"Fogueira Santa").replace(/\[([^\[\]]+)\]|\(([^()]+)\)/g,(whole,square,round)=>{
    const part = String(square ?? round).trim();
    if (/^@?cancoesiurd$/i.test(part)) return " ";
    return consume(part) ? " " : whole;
  });
  const pieces = marked.split(/\s+[-–—|•]\s*|\s*[-–—|•]\s+|[|•]/).map(x=>x.trim()).filter(Boolean);
  const title:string[]=[];
  for (const piece of pieces) {
    if (consume(piece)) continue;
    // Compact labels, e.g. "QUA-Busca-Paz-PB". Preserve internal hyphens.
    let rest = piece;
    while (rest.includes("-") && (days.size || meetings.has(tagKey(rest.split("-")[0]!)) || /-pb$/i.test(rest))) {
      const left = rest.indexOf("-");
      const right = rest.lastIndexOf("-");
      if (consume(rest.slice(0,left))) rest=rest.slice(left+1);
      else if (consume(rest.slice(right+1))) rest=rest.slice(0,right);
      else break;
      if (consume(rest)) { rest=""; break; }
    }
    if (rest) title.push(rest);
  }
  if (days.has("fju")) days.delete("reuniao-familia");
  const day = days.size===1 ? [...days][0] : "";
  const meeting = common.meeting || (days.size ? day || "" : remembered.meeting);
  const stage = [...stages][0] ?? "";
  const detected = options(meeting).find(c=>c.id===stage || c.id==="fju-"+stage);
  const fallback = !common.meeting && !days.size && meeting===remembered.meeting ? remembered.category : "";
  const clean = title.join(" - ") || pieces.filter(p=>!versions.has(tagKey(p))).join(" - ") || source || original;
  const review = kinds.size>1 ? "Há mais de uma versão indicada. Confira a versão." :
    !common.category && stages.size>1 ? "Há mais de uma categoria indicada. Confira o destino." :
    !common.category && meeting && stage && !detected ? "A categoria indicada não existe nesta reunião." : "";
  return { title: clean, meeting, variant: [...kinds][0] ?? "voz", skip:false, review,
    category: common.category || detected?.id || (stage ? "" : fallback) };
}

export function plan(tracks: Track[], existing: string[]) {
  const known = new Set(existing.map(key));
  const groups = new Map<string, Group>();
  const blocked = new Map<string,string>();
  for (const track of tracks) {
    if (track.skip) continue;
    const id = key(track.title);
    const group = groups.get(id) ?? {title:track.title.trim(), meeting:track.meeting, category:track.category, tracks:[] as Track[]};
    group.tracks.push(track);
    groups.set(id,group);
  }
  const ready: Group[] = [];
  for (const [id,group] of groups) {
    const versions = new Set(group.tracks.map(t=>t.variant));
    const reason = group.tracks.find(t=>t.review)?.review || (!id ? "Informe o título." : known.has(id) ? "Título já cadastrado. Confira na biblioteca." :
      !getMeeting(group.meeting) ? "Escolha a reunião." :
      group.tracks.some(t=>t.meeting!==group.meeting || t.category!==group.category) ? "Mesmo título em destinos diferentes. Confira ou desmarque uma faixa." :
      group.category && !options(group.meeting).some(c=>c.id===group.category) ? "Confira a categoria." :
      versions.size !== group.tracks.length ? "Versão repetida. Desmarque uma cópia ou ajuste a versão." : "");
    if (reason) group.tracks.forEach(t=>blocked.set(t.entry.id, reason));
    else ready.push(group);
  }
  return {ready,blocked};
}

export async function runQueue(groups: Group[], stop:()=>boolean, send:(g:Group)=>Promise<void>) {
  let count = 0;
  for (const group of groups) {
    if (stop()) break;
    await send(group);
    count++;
  }
  return count;
}

type History = Partial<Record<Variant, Destination & {count:number}>>;
export function learn(history:History, group:Group):History {
  const next = {...history};
  for(const {variant} of group.tracks) {
    const prev=history[variant];
    const same=prev?.meeting===group.meeting && prev.category===group.category;
    next[variant]={meeting:group.meeting,category:group.category,count:same ? prev.count+1 : 1};
  }
  return next;
}

export function recall(raw:string|null):History {
  const history:History={};
  try {
    const data=JSON.parse(raw??"null");
    for(const v of ["voz","fundo","refrao"] as const) {
      const item=data?.[v];
      const dest=destination(JSON.stringify(item)??null);
      if(dest.meeting && Number.isSafeInteger(item?.count) && item.count>0)
        history[v]={...dest,count:item.count};
    }
  } catch { /* only local suggestions */ }
  return history;
}

export function smartDraft(name:string,common:Destination,last:Destination,history:History) {
  const initial=suggest(name,common,{meeting:"",category:""});
  if(initial.meeting || common.meeting) return {...initial,learned:false};
  const choice=history[initial.variant];
  const learned=!!choice && choice.count>=2;
  const draft=suggest(name,common,learned ? choice : last);
  return {...draft, learned:learned && !!draft.meeting};
}
