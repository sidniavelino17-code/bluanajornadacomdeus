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

export function lrcOffset(text: string) {
  return Number(text.match(/^[ \t]*\[offset:([+-]?\d{1,8})\][ \t]*\r?$/im)?.[1] ?? 0) / 1000;
}

export type LyricLine = {
  text: string;
  time: number | null;
  words?: { time: number; text: string }[];
};

// Enhanced LRC timestamps are absolute. A repeated line shifts all its words together.
function splitWords(row: string, start: number, offset: number) {
  const tags = [...row.matchAll(/<(\d{1,6}):([0-5]\d(?:\.\d+)?)>/g)];
  if (!tags.length) return;
  const words = [{ time: start, text: row.slice(0, tags[0].index) }];
  for (const [i, match] of tags.entries()) {
    const time = Number(match[1]) * 60 + Number(match[2]) - offset;
    const text = row.slice((match.index ?? 0) + match[0].length, tags[i + 1]?.index);
    words.push({ time, text });
  }
  return words.filter(word => word.text.length > 0);
}

export function timeline(text: string) {
  const lines: LyricLine[] = [];
  const offset = lrcOffset(text);
  let wordBudget = limit;
  for (let row of text.split(/\r\n?|\n/)) {
    if (metadata.test(row)) continue;
    const times: number[] = [];
    let match;
    while ((match = tag.exec(row))) {
      times.push(Math.max(0, Number(match[1])*60 + Number(match[2]) - offset));
      row = row.slice(match[0].length);
    }
    if (!times.length) lines.push({ text: row, time: null });
    const words = times.length ? splitWords(row, times[0], offset) : undefined;
    const plain = words ? words.map(word => word.text).join("") : row;
    wordBudget -= times.length * (words?.length ?? 0);
    for (const time of times) {
      if (!words || wordBudget < 0) lines.push({ text: plain, time });
      else lines.push({
        text: plain,
        time,
        words: words.map(word => ({ text: word.text, time: word.time + (time - times[0]) })),
      });
    }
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


// Index once per edit, including silent entries that end the preceding verse.
export function indexCues(lines: LyricLine[]) {
  const entries = lines.flatMap(({ time, text }, i) => {
    if (time === null) return [];
    const silent = !text.trim() || /^\s*\[instrumental\]\s*$/i.test(text);
    return [{ time, i, silent }];
  }).sort((a, b) => a.time - b.time || Number(b.silent) - Number(a.silent));
  // Use the same row for preview and playback if several tags share a timestamp.
  const cues = entries.filter((entry, i) => entry.time !== entries[i + 1]?.time);
  return { cues, verses: cues.filter(cue => !cue.silent) };
}

function firstAfter(entries: { time: number }[], time: number) {
  let lo = 0, hi = entries.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (entries[mid].time <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function lyricPosition(
  { cues, verses }: ReturnType<typeof indexCues>,
  time: number,
  lead: number,
) {
  const current = cues[firstAfter(cues, time) - 1];
  const next = verses[firstAfter(verses, time)];
  const remaining = next ? next.time - time : 0;
  return {
    index: current?.i ?? -1,
    instrumental: current?.silent ?? false,
    next: next?.i ?? -1,
    upcoming: next && lead > 0 && remaining <= lead ? next.i : -1,
    seconds: Math.ceil(remaining),
  };
}
