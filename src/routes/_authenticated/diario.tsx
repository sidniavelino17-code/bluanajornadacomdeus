import { createFileRoute } from "@tanstack/react-router";
import { BookHeart } from "lucide-react";

import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/diario")({
  head: () => pageHead("Diário Espiritual", "Um espaço pessoal para registrar aprendizados e reflexões da leitura bíblica."),
  component: SpiritualJournalPage,
});

function SpiritualJournalPage() {
  return (
    <div className="mx-auto max-w-2xl py-8 text-center">
      <BookHeart className="mx-auto size-12 text-primary" aria-hidden="true" />
      <h1 className="mt-5 text-3xl font-bold md:text-4xl">Diário Espiritual</h1>
      <p className="mt-3 inline-flex rounded-full bg-amber-500/10 px-3 py-1 text-sm font-semibold text-amber-300">
        Em manutenção
      </p>
      <p className="mx-auto mt-5 max-w-md leading-relaxed text-muted-foreground">
        Estamos preparando este espaço para você registrar seus aprendizados e reflexões com segurança.
      </p>
    </div>
  );
}
