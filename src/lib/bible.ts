/** Chapter counts: https://www.pray.com/bible/kjv/ (66-book canon). No Scripture text is reproduced. */
const catalog: [string, number][] = [
  ["Gênesis",50],["Êxodo",40],["Levítico",27],["Números",36],["Deuteronômio",34],
  ["Josué",24],["Juízes",21],["Rute",4],["1 Samuel",31],["2 Samuel",24],["1 Reis",22],["2 Reis",25],
  ["1 Crônicas",29],["2 Crônicas",36],["Esdras",10],["Neemias",13],["Ester",10],["Jó",42],["Salmos",150],
  ["Provérbios",31],["Eclesiastes",12],["Cantares",8],["Isaías",66],["Jeremias",52],["Lamentações",5],
  ["Ezequiel",48],["Daniel",12],["Oseias",14],["Joel",3],["Amós",9],["Obadias",1],["Jonas",4],
  ["Miqueias",7],["Naum",3],["Habacuque",3],["Sofonias",3],["Ageu",2],["Zacarias",14],["Malaquias",4],
  ["Mateus",28],["Marcos",16],["Lucas",24],["João",21],["Atos",28],["Romanos",16],["1 Coríntios",16],
  ["2 Coríntios",13],["Gálatas",6],["Efésios",6],["Filipenses",4],["Colossenses",4],
  ["1 Tessalonicenses",5],["2 Tessalonicenses",3],["1 Timóteo",6],["2 Timóteo",4],["Tito",3],
  ["Filemom",1],["Hebreus",13],["Tiago",5],["1 Pedro",5],["2 Pedro",3],["1 João",5],["2 João",1],
  ["3 João",1],["Judas",1],["Apocalipse",22],
];
export const BIBLE_BOOKS = catalog.map(([name, chapters], i) => ({ id: i + 1, name, chapters, testament: i < 39 ? "Antigo Testamento" : "Novo Testamento" }));
export interface BibleChapter { book_id: number; chapter: number }
export const chapterKey = (c: BibleChapter) => `${c.book_id}:${c.chapter}`;
export const ALL_CHAPTERS: BibleChapter[] = BIBLE_BOOKS.flatMap(b => Array.from({ length: b.chapters }, (_, i) => ({ book_id: b.id, chapter: i + 1 })));
export const ANNUAL_PLAN = Array.from({ length: 365 }, (_, i) => ALL_CHAPTERS.slice(Math.floor(i * ALL_CHAPTERS.length / 365), Math.floor((i + 1) * ALL_CHAPTERS.length / 365)));
export function isBibleChapter(value: unknown): value is BibleChapter {
  if (!value || typeof value !== "object" || !("book_id" in value) || !("chapter" in value)) return false;
  const book = BIBLE_BOOKS.find(b => b.id === value.book_id);
  return !!book && typeof value.chapter === "number" && Number.isInteger(value.chapter) && value.chapter >= 1 && value.chapter <= book.chapters;
}
export function readKeys(chapters: BibleChapter[]) { return new Set(chapters.filter(isBibleChapter).map(chapterKey)); }
export function dayComplete(day: BibleChapter[], read: Set<string>) { return day.length > 0 && day.every(c => read.has(chapterKey(c))); }
export function completedDays(read: Set<string>) { return ANNUAL_PLAN.filter(day => dayComplete(day, read)).length; }
export function passageLabel(day: BibleChapter[]) {
  return BIBLE_BOOKS.flatMap(book => {
    const list = day.filter(c => c.book_id === book.id);
    const first = list[0]; const last = list[list.length - 1];
    return first && last ? [`${book.name} ${first.chapter}${last.chapter !== first.chapter ? `–${last.chapter}` : ""}`] : [];
  }).join(" • ");
}
export function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
}
export function validDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value;
}
export function planDay(start: string, today = localDate()) {
  return Math.max(1, Math.min(365, Math.floor((Date.parse(today) - Date.parse(start)) / 86400000) + 1));
}
export interface BibleProgress { startDate: string | null; chapters: BibleChapter[] }
export function parseBibleProgress(value: unknown): BibleProgress {
  if (!value || typeof value !== "object" || !("startDate" in value) || !("chapters" in value) || (value.startDate !== null && !validDate(value.startDate)) || !Array.isArray(value.chapters) || !value.chapters.every(isBibleChapter)) throw new Error("O progresso bíblico do backup é inválido.");
  return { startDate: value.startDate, chapters: [...new Map(value.chapters.map(c => [chapterKey(c), { book_id: c.book_id, chapter: c.chapter }])).values()] };
}
