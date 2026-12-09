export interface LyricSegment {
  marker: boolean;
  text: string;
}

export const LYRIC_MARKERS = [
  "Refrão",
  "Fundo",
  "Bateria",
  "Refrão Bateria",
  "Volta para o início",
] as const;

/** Splits lyrics into lines, and each line into plain text and [marker] segments. */
export function parseLyrics(text: string): LyricSegment[][] {
  return text.split(/\r?\n/).map((line) => {
    const segments: LyricSegment[] = [];
    for (const part of line.split(/(\[[^\]\n]+\])/)) {
      if (part === "") continue;
      const match = /^\[([^\]]+)\]$/.exec(part);
      const label = match?.[1]?.trim();
      if (label) segments.push({ marker: true, text: label });
      else segments.push({ marker: false, text: part });
    }
    return segments;
  });
}
