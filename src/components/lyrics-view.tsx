import { parseLyrics } from "@/lib/lyrics";

export function LyricsView({ text, fontSize }: { text: string; fontSize: number }) {
  if (!text.trim()) {
    return <p className="text-sm text-muted-foreground">Esta música ainda não tem letra cadastrada.</p>;
  }
  const lines = parseLyrics(text);
  return (
    <div className="leading-relaxed font-medium" style={{ fontSize: `${fontSize}px` }} data-testid="lyrics">
      {lines.map((segments, i) =>
        segments.length === 0 ? (
          <div key={i} className="h-[0.9em]" />
        ) : (
          <p key={i} className="py-[0.12em]">
            {segments.map((seg, j) =>
              seg.marker ? (
                <span
                  key={j}
                  data-marker
                  className="mr-2 inline-block rounded-md border border-tone-amber/40 bg-tone-amber/15 px-2 py-0.5 align-middle text-[0.62em] font-bold uppercase tracking-wider text-tone-amber"
                >
                  {seg.text}
                </span>
              ) : (
                <span key={j}>{seg.text}</span>
              ),
            )}
          </p>
        ),
      )}
    </div>
  );
}
