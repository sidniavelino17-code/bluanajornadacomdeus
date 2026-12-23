import { BookOpenText, ChevronLeft, ChevronRight, Download, FileText, Type } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import tips from "@/data/dicas-de-fe.json";

const pdf = "/50-Dicas-para-a-sua-Fe.pdf";
// The PDF starts with a cover, followed by two tips on each page.
const pages = ["Capa", ...tips.filter((tip) => tip.number % 2 === 1).map(
  (tip) => `Dicas ${tip.number} e ${tip.number + 1}`,
)];

export function FaithTipsReader() {
  const [page, setPage] = useState(1);
  const [largeText, setLargeText] = useState(false);
  const pageLabel = `Página ${page} de ${pages.length}`;
  const currentTips = page === 1 ? [] : tips.slice((page - 2) * 2, (page - 1) * 2);

  function goTo(next: number) {
    setPage(next);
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
        <div role="group" aria-label="Modo de leitura" className="flex max-w-full rounded-xl border bg-card p-1">
          <Button variant={largeText ? "ghost" : "default"} className="min-h-11 px-3"
            aria-pressed={!largeText} onClick={() => setLargeText(false)}>
            <FileText aria-hidden="true" /> Original
          </Button>
          <Button variant={largeText ? "default" : "ghost"} className="min-h-11 px-3"
            aria-pressed={largeText} onClick={() => setLargeText(true)}>
            <Type aria-hidden="true" /> Texto maior
          </Button>
        </div>
        <span role="status" className="text-sm text-muted-foreground">{pageLabel}</span>
      </div>

      <div className="sticky top-[calc(4.25rem+1px)] z-10 flex items-center gap-2 bg-background/95 py-3 backdrop-blur-xl">
        <Button aria-label="Página anterior" variant="outline" className="min-h-11 min-w-11 px-2"
          disabled={page === 1} onClick={() => goTo(page - 1)}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <select aria-label="Escolher página" value={page} onChange={(event) => goTo(Number(event.target.value))}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-2 text-center font-medium text-foreground">
          {pages.map((label, i) => <option key={label} value={i + 1}>{label}</option>)}
        </select>
        <Button aria-label="Próxima página" className="min-h-11 min-w-11 px-2"
          disabled={page === pages.length} onClick={() => goTo(page + 1)}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>

      {!largeText && (
        <a className="block overflow-hidden rounded-lg bg-white shadow-lg" href={`${pdf}#page=${page}`}
          target="_blank" rel="noopener noreferrer" aria-label="Abrir PDF original em outra aba">
          <img key={page} src={`/dicas-de-fe/pagina-${String(page).padStart(2, "0")}.webp`}
            alt={`${pageLabel} — ${pages[page - 1]}`} width={1310} height={1853}
            className="h-auto w-full" onError={() => setLargeText(true)} />
        </a>
      )}

      <div className={largeText ? "divide-y rounded-2xl border bg-card px-5 sm:px-8" : "sr-only"}>
        {page === 1 && (
          <div className="py-12 text-center">
            <h2 className="text-3xl font-bold">50 DICAS<br />para a sua Fé</h2>
            <p className="mt-6 text-lg">Título, dica e Palavra de fé — 2 dicas por folha</p>
            {largeText && <Button className="mt-6 min-h-11" onClick={() => goTo(2)}>Começar a ler</Button>}
          </div>
        )}
        {currentTips.map((tip) => (
          <article key={tip.number} className="space-y-4 py-6 text-lg leading-relaxed">
            <p className="text-sm font-bold uppercase tracking-wide text-gold">Dica {tip.number} de {tips.length}</p>
            <h2 className="text-2xl font-bold leading-tight">{tip.title}</h2>
            {tip.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {tip.verse && (
              <blockquote className="space-y-2 border-l-2 border-gold pl-4">
                <p className="text-sm font-bold uppercase tracking-wide text-gold">Palavra de fé</p>
                <p className="italic">{tip.verse}</p>
              </blockquote>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
