import { BookOpenText, ChevronLeft, ChevronRight, Download, Type } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import tips from "@/data/dicas-de-fe.json";

const pdf = "/50-Dicas-para-a-sua-Fe.pdf";
export function FaithTipsReader() {
  const [index, setIndex] = useState(0);
  const [largeText, setLargeText] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const tip = tips[index];

  function goTo(next: number) {
    if (next < 0 || next >= tips.length || next === index) return;
    setIndex(next);
    window.scrollTo(0, 0);
  }

  return (
    <section aria-labelledby="faith-title" className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 id="faith-title" className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          <BookOpenText className="size-6 shrink-0 text-primary" aria-hidden="true" />
          Dicas de Fé
        </h1>
        <Button asChild variant="outline" className="min-h-11 px-3">
          <a href={pdf} download>
            <Download aria-hidden="true" /> Baixar PDF
          </a>
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span role="status" className="text-sm font-semibold text-primary">
          Dica {tip.number} de {tips.length}
        </span>
        <Button variant={largeText ? "default" : "outline"} className="min-h-11 px-3"
          aria-pressed={largeText} onClick={() => setLargeText(!largeText)}>
          <Type aria-hidden="true" /> Texto maior
        </Button>
      </div>
      <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary motion-safe:transition-all"
          style={{ width: ((index + 1) / tips.length) * 100 + "%" }} />
      </div>

      <div className="sticky top-[calc(4.25rem+1px)] z-10 flex items-center gap-2 bg-background/95 py-3 backdrop-blur-xl">
        <Button aria-label="Dica anterior" variant="outline" className="min-h-11 min-w-11 px-2"
          disabled={index === 0} onClick={() => goTo(index - 1)}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <select aria-label="Escolher dica" value={tip.number} onChange={(event) => goTo(Number(event.target.value) - 1)}
          className="min-h-11 min-w-0 w-0 flex-1 truncate rounded-lg border border-input bg-card px-2 font-medium text-foreground">
          {tips.map((item) => <option key={item.number} value={item.number}>{item.number}. {item.title}</option>)}
        </select>
        <Button aria-label="Próxima dica" className="min-h-11 min-w-11 px-2"
          disabled={index === tips.length - 1} onClick={() => goTo(index + 1)}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>

      <article aria-labelledby="tip-title"
        className="min-w-0 [overflow-wrap:anywhere] touch-pan-y touch-pinch-zoom space-y-5 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm sm:p-8"
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={({ changedTouches }) => {
          const origin = start.current;
          start.current = null;
          if (!origin || !changedTouches.length) return;
          const dx = changedTouches[0].clientX - origin.x;
          const dy = changedTouches[0].clientY - origin.y;
          if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            goTo(index + (dx < 0 ? 1 : -1));
          }
        }}>
        <h2 id="tip-title" className="text-2xl font-bold leading-tight text-primary">{tip.title}</h2>
        <div className={largeText ? "space-y-4 text-xl leading-relaxed" : "space-y-4 text-base leading-relaxed sm:text-lg"}>
          {tip.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          {tip.verse && (
            <blockquote className="space-y-2 rounded-r-xl border-l-2 border-gold bg-primary/5 p-4">
              <p className="text-sm font-bold uppercase tracking-wide text-gold">Palavra de fé</p>
              <p className="italic">{tip.verse}</p>
            </blockquote>
          )}
        </div>
      </article>
      <p className="mt-3 text-center text-sm text-muted-foreground">Deslize para o lado para mudar de dica</p>
      <a href={pdf + "#page=" + (2 + Math.floor(index / 2))} target="_blank" rel="noopener noreferrer"
        className="mx-auto flex min-h-11 w-fit items-center text-sm font-medium text-primary underline">
        Abrir PDF original
      </a>
    </section>
  );
}
