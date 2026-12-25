export function isCorinho(meetingId: string | null, category?: string): boolean {
  return category === "corinhos" && (meetingId === "corrente-70" || meetingId === "ponto-luz");
}
export function parseLyrics(lyric: string) {
  return lyric.split(/\r?\n/).flatMap(line => {
    const m = line.match(/^\[(\d+):(\d{2}(?:\.\d+)?)\](.*)$/);
    if (!m || Number(m[2]) >= 60) return [];
    const time = Number(m[1])*60+Number(m[2]);
    return Number.isFinite(time) ? [{time,text:m[3]}] : [];
  }).sort((a,b)=>a.time-b.time);
}
export function activeLyric(lines: ReturnType<typeof parseLyrics>, time: number) {
  return lines.reduce((last,line,i)=>line.time<=time?i:last,-1);
}
