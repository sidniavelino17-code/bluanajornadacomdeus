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

export const ALL_CATEGORIES: readonly MeetingCategory[] = [
  ...STANDARD_CATEGORIES,
  ...FJU_CATEGORIES,
];

export function getMeeting(id: string): Meeting | undefined {
  return MEETINGS.find((m) => m.id === id);
}

export function categoriesFor(meeting: Meeting): readonly MeetingCategory[] {
  return meeting.kind === "fju" ? FJU_CATEGORIES : STANDARD_CATEGORIES;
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
