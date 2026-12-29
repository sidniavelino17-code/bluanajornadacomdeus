export type Tone = "amber" | "blue" | "violet" | "rose" | "emerald";

export type CategoryIcon =
  | "clock"
  | "sunrise"
  | "gift"
  | "flame"
  | "sparkles"
  | "hands"
  | "rocket"
  | "zap"
  | "party";

export interface MeetingCategory {
  id: string;
  label: string;
  tone: Tone;
  icon: CategoryIcon;
}

export interface Meeting {
  id: string;
  day: string;
  name: string;
  kind: "standard" | "fju";
}

export const MEETINGS: readonly Meeting[] = [
  { id: "prosperidade", day: "Segunda-feira", name: "Prosperidade com Deus", kind: "standard" },
  { id: "corrente-70", day: "Terça-feira", name: "Corrente dos 70", kind: "standard" },
  { id: "estudo-palavra", day: "Quarta-feira", name: "Estudo da Palavra", kind: "standard" },
  { id: "terapia-amor", day: "Quinta-feira", name: "Terapia do Amor", kind: "standard" },
  { id: "ponto-luz", day: "Sexta-feira", name: "Ponto de Luz", kind: "standard" },
  { id: "jejum-coletivo", day: "Sábado", name: "Jejum Coletivo", kind: "standard" },
  { id: "reuniao-familia", day: "Domingo", name: "Reunião da Família", kind: "standard" },
  { id: "fju", day: "Domingo", name: "FJU Encontro Jovem", kind: "fju" },
];

export const STANDARD_CATEGORIES: readonly MeetingCategory[] = [
  { id: "antes", label: "Antes da Reunião", tone: "amber", icon: "clock" },
  { id: "inicio", label: "Início da Reunião", tone: "blue", icon: "sunrise" },
  { id: "primicias", label: "Primícias", tone: "blue", icon: "gift" },
  { id: "busca", label: "Busca", tone: "blue", icon: "flame" },
  { id: "pos-busca", label: "Pós-Busca", tone: "blue", icon: "sparkles" },
  { id: "fundos-oracao", label: "Fundos de Oração", tone: "amber", icon: "hands" },
];

export const FJU_CATEGORIES: readonly MeetingCategory[] = [
  { id: "fju-inicio", label: "Música de Início", tone: "violet", icon: "rocket" },
  { id: "fju-agitacao", label: "Músicas de Agitação", tone: "rose", icon: "zap" },
  { id: "fju-brincadeiras", label: "Música de Brincadeiras", tone: "emerald", icon: "party" },
  { id: "fju-busca", label: "Música de Busca", tone: "blue", icon: "flame" },
];

const EXTRA_CATEGORIES: readonly MeetingCategory[] = [
 {id:"clamor",label:"Clamor",tone:"blue",icon:"hands"},
 {id:"corinhos",label:"Corinhos",tone:"blue",icon:"sparkles"},
 {id:"pos-palestra",label:"Oração Pós Palestra",tone:"blue",icon:"hands"},
 {id:"entrega",label:"Oração de Entrega",tone:"blue",icon:"hands"},
 {id:"familia-casais",label:"Oração Pela Família/ Casais",tone:"blue",icon:"hands"},
 {id:"milagre",label:"Oração Milagre",tone:"blue",icon:"hands"},
 {id:"familia",label:"Família",tone:"blue",icon:"hands"},
 {id:"fogueira-santa",label:"Entrega (Fogueira Santa)",tone:"blue",icon:"flame"},
];
export const PURPOSES: readonly MeetingCategory[] = [
  {id:"oracao",label:"Oração",icon:"hands",tone:"blue"},
  {id:"busca-espirito",label:"Busca do Espírito Santo",icon:"flame",tone:"blue"},
  {id:"guerra",label:"Guerra espiritual",icon:"zap",tone:"blue"},
  {id:"adoracao",label:"Adoração",icon:"sparkles",tone:"blue"},
  {id:"louvor",label:"Louvor e celebração",icon:"party",tone:"blue"},
  {id:"ofertas",label:"Ofertas e dízimos",icon:"gift",tone:"blue"},
  {id:"ceia",label:"Santa Ceia",icon:"hands",tone:"blue"},
  {id:"fundos",label:"Fundos musicais",icon:"sparkles",tone:"blue"},
  {id:"apelo",label:"Apelo e entrega",icon:"hands",tone:"blue"},
  {id:"encerramento",label:"Encerramento",icon:"sunrise",tone:"blue"},
];

// Os filtros da biblioteca reutilizam os vínculos dos roteiros semanais.
const themes:Record<string,string> = {
  "corrente-70":"Cura", "estudo-palavra":"Fortalecimento espiritual",
  "ponto-luz":"Libertação", "jejum-coletivo":"Casos impossíveis",
  "reuniao-familia":"Encontro com Deus",
};
export const LIBRARY_MEETINGS: readonly Meeting[] = [
  ...MEETINGS.map(m=>({...m,name:themes[m.id] ?? m.name})),
  {id:"especiais",day:"Extra",name:"Reuniões especiais",kind:"standard"},
];
export function libraryCategories(m:Meeting) {
  const base=categoriesFor(m);
  const extra=["inicio","primicias","entrega","busca"].filter(id=>!base.some(c=>c.id===id) &&
    (m.id==="especiais" || (id==="entrega" && m.id==="prosperidade")));
  return [...base,...ALL_CATEGORIES.filter(c=>extra.includes(c.id)),...PURPOSES];
}

export const ALL_CATEGORIES: readonly MeetingCategory[] = [
  ...STANDARD_CATEGORIES,
  ...FJU_CATEGORIES,
  ...EXTRA_CATEGORIES,
  ...PURPOSES,
];

export function getMeeting(id: string): Meeting | undefined {
  return MEETINGS.find((m) => m.id === id) ?? LIBRARY_MEETINGS.find(m=>m.id===id);
}

const STAGES: Record<string, readonly (readonly [string,string])[]> = {
 prosperidade:[["inicio","Início"],["clamor","Clamor"],["primicias","Primícias/Oferta"],["pos-palestra","Oração Pós Palestra"]],
 "corrente-70":[["inicio","Início"],["corinhos","Corinhos"],["entrega","Oração de Entrega"]],
 "estudo-palavra":[["inicio","Início da Reunião"],["primicias","Primícias"],["busca","Busca"],["pos-busca","Pós Busca"]],
 "terapia-amor":[["inicio","Início da Reunião"],["familia-casais","Oração Pela Família/ Casais"],["primicias","Primícias/Oferta"],["busca","Busca"]],
 "ponto-luz":[["inicio","Início"],["corinhos","Corinhos"],["primicias","Primícias/Oferta"],["entrega","Oração de Entrega"]],
 "jejum-coletivo":[["inicio","Clamor/início"],["primicias","Primícias"],["entrega","Oração de Entrega"]],
 "reuniao-familia":[["inicio","Início da Reunião"],["milagre","Oração Milagre"],["familia","Família"],["primicias","Primícias"],["fogueira-santa","Entrega (Fogueira Santa)"],["busca","Busca"],["pos-busca","Pós Busca"]],
 fju:[["fju-inicio","Início"],["fju-agitacao","Agitação"],["fju-busca","Busca"]],
};
export function isIndependentCategory(id: string): boolean {
 return id === "antes" || id === "fundos-oracao" || id === "fju-brincadeiras";
}
export function roteiroCategories(meeting: Meeting): MeetingCategory[] {
 return (STAGES[meeting.id] ?? []).flatMap(([id,label])=>{
  const category=ALL_CATEGORIES.find(c=>c.id===id);
  return category?[{...category,label}]:[];
 });
}
export function categoriesFor(meeting: Meeting): readonly MeetingCategory[] {
 const stages=roteiroCategories(meeting);
 const before=STANDARD_CATEGORIES.filter(c=>c.id==="antes");
 return [...before,...stages];
}
export function meetingStageLabel(meeting: Meeting | undefined, id: string): string {
 return (meeting && roteiroCategories(meeting).find(c=>c.id===id)?.label) || categoryLabel(id);
}

export function categoryLabel(id: string): string {
  return ALL_CATEGORIES.find((c) => c.id === id)?.label ?? "";
}

/** A song is available in a meeting only when it was explicitly linked to it. */
export function songsForMeeting<T extends { meetings: string[] }>(
  songs: readonly T[],
  meetingId: string,
): T[] {
  return songs.filter((s) => s.meetings.includes(meetingId));
}
