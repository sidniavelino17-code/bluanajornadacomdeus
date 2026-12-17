import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BookHeart, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/head";
import {
  deleteSpiritualJournalEntry,
  keys,
  saveSpiritualJournalEntry,
  spiritualJournalQuery,
  type SpiritualJournalEntry,
  type SpiritualJournalInput,
} from "@/lib/library";

export const Route = createFileRoute("/_authenticated/diario")({
  loader: ({ context }) => context.queryClient.ensureQueryData(spiritualJournalQuery),
  head: () => pageHead("Diário Espiritual", "Um espaço pessoal para registrar aprendizados e reflexões da leitura bíblica."),
  component: SpiritualJournalPage,
  errorComponent: SpiritualJournalRouteError,
  notFoundComponent: RouteNotFound,
});

function SpiritualJournalRouteError({ error, reset }: ErrorComponentProps) {
  const message = error instanceof Error ? error.message : String(error);
  const journalTableMissing =
    /spiritual_journal_entries|42P01|PGRST205|schema cache|does not exist/i.test(message);

  if (!journalTableMissing) return <RouteError error={error} reset={reset} />;

  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <BookHeart className="mx-auto size-9 text-muted-foreground" />
      <h1 className="mt-4 text-xl font-semibold">Diário ainda não disponível</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Esta área ainda aguarda a configuração da tabela e das regras de acesso no banco de dados.
        Por enquanto, os registros não podem ser carregados nem salvos. Nenhum dado foi salvo.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Voltar às reuniões</Link>
      </Button>
    </div>
  );
}

const emptyDraft: SpiritualJournalInput = { title: "", scripture: "", learning: "", reflection: "" };

function SpiritualJournalPage() {
  const { data: entries } = useSuspenseQuery(spiritualJournalQuery);
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SpiritualJournalInput>(emptyDraft);
  const [editing, setEditing] = useState<SpiritualJournalEntry | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<SpiritualJournalEntry | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.spiritualJournal });
  const save = useMutation({
    mutationFn: () => saveSpiritualJournalEntry(draft, editing?.id),
    onSuccess: async () => {
      await refresh();
      toast.success(editing ? "Registro atualizado." : "Registro salvo no seu diário.");
      setFormOpen(false);
      setEditing(null);
      setDraft(emptyDraft);
    },
    onError: (error: Error) => toast.error(error.message || "Não foi possível salvar."),
  });
  const remove = useMutation({
    mutationFn: deleteSpiritualJournalEntry,
    onSuccess: async () => {
      await refresh();
      toast.success("Registro excluído.");
      setDeleting(null);
    },
    onError: () => toast.error("Não foi possível excluir o registro."),
  });

  const openNew = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setFormOpen(true);
  };
  const openEdit = (entry: SpiritualJournalEntry) => {
    setEditing(entry);
    setDraft({ title: entry.title, scripture: entry.scripture, learning: entry.learning, reflection: entry.reflection });
    setFormOpen(true);
  };
  const card = "rounded-2xl border border-border bg-card p-5";

  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-primary"><BookHeart className="size-4" /> Sua caminhada com Deus</p>
          <h1 className="text-3xl font-bold md:text-4xl">Diário Espiritual</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">Registre o que a Palavra ensinou e acompanhe suas reflexões ao longo do tempo.</p>
        </div>
        <Button className="min-h-11" onClick={openNew}><Plus /> Novo registro</Button>
      </div>

      {formOpen && (
        <section className={card} aria-label="Formulário do diário">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{editing ? "Editar registro" : "Novo registro"}</h2>
            <Button variant="ghost" size="icon" aria-label="Fechar formulário" onClick={() => setFormOpen(false)}><X /></Button>
          </div>
          <form className="mt-4 grid gap-4" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
            <div className="grid gap-2"><Label htmlFor="journal-title">Título</Label><Input id="journal-title" className="min-h-11" maxLength={120} required value={draft.title} onChange={e => setDraft(v => ({ ...v, title: e.target.value }))} placeholder="Ex.: Aprendendo a confiar" /></div>
            <div className="grid gap-2"><Label htmlFor="journal-scripture">Referência bíblica</Label><Input id="journal-scripture" className="min-h-11" maxLength={120} value={draft.scripture} onChange={e => setDraft(v => ({ ...v, scripture: e.target.value }))} placeholder="Ex.: Salmos 23:1-4" /></div>
            <div className="grid gap-2"><Label htmlFor="journal-learning">O que aprendi na Palavra?</Label><Textarea id="journal-learning" rows={4} maxLength={10000} value={draft.learning} onChange={e => setDraft(v => ({ ...v, learning: e.target.value }))} placeholder="Registre os ensinamentos que chamaram sua atenção..." /></div>
            <div className="grid gap-2"><Label htmlFor="journal-reflection">Minha reflexão e aplicação</Label><Textarea id="journal-reflection" rows={4} maxLength={10000} value={draft.reflection} onChange={e => setDraft(v => ({ ...v, reflection: e.target.value }))} placeholder="Como posso colocar esse aprendizado em prática?" /></div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" className="min-h-11" onClick={() => setFormOpen(false)}>Cancelar</Button>
              <Button type="submit" className="min-h-11" disabled={save.isPending}><Save />{save.isPending ? "Salvando…" : "Salvar registro"}</Button>
            </div>
          </form>
        </section>
      )}

      {entries.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {entries.map(entry => (
            <article key={entry.id} className={card}>
              <p className="text-xs text-muted-foreground">{format(new Date(entry.created_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
              <h2 className="mt-2 text-xl font-semibold">{entry.title}</h2>
              {entry.scripture && <p className="mt-1 text-sm font-medium text-primary">{entry.scripture}</p>}
              {entry.learning && <div className="mt-4"><h3 className="text-sm font-semibold">Aprendizado</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{entry.learning}</p></div>}
              {entry.reflection && <div className="mt-4"><h3 className="text-sm font-semibold">Reflexão</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{entry.reflection}</p></div>}
              <div className="mt-5 flex gap-2 border-t border-border pt-3">
                <Button variant="outline" className="min-h-10" onClick={() => openEdit(entry)}><Pencil /> Editar</Button>
                <Button variant="ghost" className="min-h-10 text-muted-foreground" onClick={() => setDeleting(entry)}><Trash2 /> Excluir</Button>
              </div>
            </article>
          ))}
        </div>
      ) : !formOpen ? (
        <div className="rounded-2xl border border-dashed border-border px-5 py-12 text-center">
          <BookHeart className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-3 text-lg font-semibold">Seu diário está começando</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Depois da sua leitura bíblica, registre aqui o que aprendeu e como deseja viver esse ensinamento.</p>
          <Button className="mt-5 min-h-11" onClick={openNew}><Plus /> Criar primeiro registro</Button>
        </div>
      ) : null}

      <ConfirmDialog open={deleting !== null} onOpenChange={open => !open && !remove.isPending && setDeleting(null)} title={`Excluir "${deleting?.title ?? "este registro"}"?`} description="Este registro será apagado da sua conta. Esta ação não pode ser desfeita." confirmLabel={remove.isPending ? "Excluindo…" : "Excluir registro"} onConfirm={() => { if (deleting) remove.mutate(deleting.id); }} />
    </div>
  );
}
