import { audioTitle, type Entry } from "./audio-inbox";
import { categoriesFor, getMeeting, MEETINGS } from "./meetings";
import type { Variant } from "./library";

export type Destination = { meeting: string; category: string };
export type Draft = Destination & { title: string; variant: Variant; skip: boolean };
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

const labels: Record<string,string> = {
  abertura:"inicio", inicio:"inicio", oferta:"primicias", primicias:"primicias",
  busca:"busca", "pos busca":"pos-busca", "pos-busca":"pos-busca",
  agitacao:"fju-agitacao", corinhos:"corinhos", clamor:"clamor", antes:"antes",
};
const variants: Record<string,Variant> = {
  instrumental:"fundo", "fundo de oracao":"fundo", "fundo instrumental":"fundo", playback:"fundo", fundo:"fundo", refrao:"refrao", voz:"voz", "com voz":"voz",
};

// Only strip standalone tags. A title such as "Minha Busca" stays intact.
export function suggest(name: string, common: Destination, remembered: Destination): Draft {
  const original = audioTitle(name);
  const parts = original.split(/\s+[-–—|]\s+|\s*[\[\]()]\s*/).map(p=>p.trim()).filter(Boolean);
  const title: string[] = [];
  let meeting = "", category = "", variant: Variant = "voz";
  for (const part of parts) {
    const tag = key(part);
    const match = tag === "fju" ? "fju" : MEETINGS.find(m=>m.kind!=="fju" &&
      [key(m.name),key(m.day),key(m.day).replace("-"," "),key(m.day).replace("-feira","")].includes(tag))?.id;
    if (match) meeting = match;
    else if (Object.hasOwn(variants,tag)) variant = variants[tag]!;
    else if (Object.hasOwn(labels,tag)) category = labels[tag]!;
    else title.push(part);
  }
  meeting = common.meeting || meeting || remembered.meeting;
  const available = options(meeting);
  const detected = available.find(c=>c.id===category || c.id==="fju-"+category);
  const fallback = !common.meeting && meeting===remembered.meeting ? remembered.category : "";
  const withoutVersion = parts.filter(p=>!Object.hasOwn(variants,key(p))).join(" - ");
  const clean = title.length === parts.length ? original : title.join(" - ") || withoutVersion || original;
  return { title: clean, meeting, variant, skip:false,
    category: common.category || detected?.id || (category ? "" : fallback) };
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
    const reason = !id ? "Informe o título." : known.has(id) ? "Título já cadastrado. Confira na biblioteca." :
      !getMeeting(group.meeting) ? "Escolha a reunião." :
      group.tracks.some(t=>t.meeting!==group.meeting || t.category!==group.category) ? "Mesmo título em destinos diferentes. Confira ou desmarque uma faixa." :
      group.category && !options(group.meeting).some(c=>c.id===group.category) ? "Confira a categoria." :
      versions.size !== group.tracks.length ? "Versão repetida. Desmarque uma cópia ou ajuste a versão." : "";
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
