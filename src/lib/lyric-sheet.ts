import type { Song, Variant } from "./library";

export const versions: Record<Variant, string> = { voz: "Voz", fundo: "Fundo", refrao: "Refrão" };
export const variants = Object.keys(versions) as Variant[];
export const limit = 20000;

export function lyricKey(song: Song, version: Variant | "star") {
  return "bluana:lyrics:v2:" + song.user_id + ":" + song.id + ":" + version;
}

export function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function save(key: string, text: string | null) {
  try {
    if (text === null) localStorage.removeItem(key);
    else localStorage.setItem(key, text);
    return true;
  } catch { return false; }
}

export function localText(song: Song, version: Variant, email: string) {
  return read(lyricKey(song, version)) ??
    (email ? read("bluana:corinho-lyrics:v1:" + email + ":" + song.id + ":" + version) : null);
}

const tag = /^\s*\[(\d{1,6}):([0-5]\d(?:\.\d+)?)\]/;
const metadata = /^\s*\[(ar|ti|al|by|offset|length|re|ve):.*\]\s*$/i;

export function timeline(text: string) {
  const lines: { text: string; time: number | null }[] = [];
  const offset = Number(text.match(/^\s*\[offset:([+-]?\d{1,8})\]\s*$/im)?.[1] ?? 0) / 1000;
  for (let row of text.split(/\r\n?|\n/)) {
    if (metadata.test(row)) continue;
    const times: number[] = [];
    let match;
    while ((match = tag.exec(row))) {
      times.push(Math.max(0, Number(match[1])*60 + Number(match[2]) - offset));
      row = row.slice(match[0].length);
    }
    if (!times.length) lines.push({ text: row, time: null });
    for (const time of times) lines.push({ text: row, time });
  }
  if (lines.every(line => line.time !== null || !line.text.trim())) {
    return lines.filter(line => line.time !== null).sort((a,b) => Number(a.time)-Number(b.time));
  }
  return lines;
}

export function stamp(seconds: number) {
  const ticks = Math.round(seconds*100);
  return "[" + String(Math.floor(ticks/6000)).padStart(2,"0") + ":" +
    ((ticks%6000)/100).toFixed(2).padStart(5,"0") + "]";
}

export async function importText(file: File) {
  if (!/\.(txt|lrc)$/i.test(file.name) || file.size > limit*4) throw Error();
  const value = (await file.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g,"\n");
  if (!value.trim() || value.length > limit || /[\0\uFFFD]/.test(value)) throw Error();
  return value;
}
