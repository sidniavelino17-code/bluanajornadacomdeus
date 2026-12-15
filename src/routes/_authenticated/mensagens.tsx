import { useMutation, useQueryClient, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BookOpenText, ChevronDown, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { SermonFormDialog } from "@/components/sermon-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { deleteSermon, keys, sermonsQuery, type Sermon } from "@/lib/library";

export const Route = createFileRoute("/_authenticated/mensagens")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q ? { q } : {};
  },
  loaderDeps: ({ search }) => ({ q: search.q ?? "" }),
  loader: ({ context, deps }) => context.queryClient.ensureInfiniteQueryData(sermonsQuery(deps.q)),
  head: () =>
    pageHead(
      "Mensagens",
      "Caderno independente de mensagens, esboços e pregações para abrir no Modo Púlpito.",
    ),
  component: MessagesPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function MessagesPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(
    sermonsQuery(q),
  );
  const sermons = data.pages.flatMap((page) => page.items);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Sermon | null>(null);
  const [deleting, setDeleting] = useState<Sermon | null>(null);
  const deleteMutation = useMutation({
    mutationFn: deleteSermon,
    onSuccess: async (_result, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.sermons }),
        queryClient.invalidateQueries({ queryKey: keys.sermon(id) }),
      ]);
      toast.success("Mensagem excluída.");
      setDeleting(null);
    },
    onError: () => toast.error("Não foi possível excluir a mensagem."),
  });

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (sermon: Sermon) => {
    setEditing(sermon);
    setFormOpen(true);
  };

  return (
    <div>
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold">
            Caderno da Palavra
          </p>
          <h1 className="mt-1 text-3xl font-bold md:text-4xl">Mensagens</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Crie esboços com temas livres e abra a mensagem no Modo Púlpito quando for ministrar.
          </p>
        </div>
        <Button className="min-h-11" onClick={openNew}>
          <Plus /> Nova mensagem
        </Button>
      </div>

      <div className="mt-6 grid gap-1.5">
        <Label htmlFor="message-search">Buscar mensagens</Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="message-search"
            className="min-h-11 pl-9"
            value={q}
            onChange={(event) => {
              const value = event.target.value;
              void navigate({ to: ".", search: value ? { q: value } : {}, replace: true });
            }}
            placeholder="Buscar por título, tema, passagem ou conteúdo"
          />
        </div>
      </div>

      {sermons.length > 0 ? (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {sermons.map((sermon) => (
            <li key={sermon.id}>
              <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-5">
                <div className="min-w-0">
                  {sermon.theme && (
                    <p className="text-xs font-bold uppercase tracking-widest text-tone-blue">
                      {sermon.theme}
                    </p>
                  )}
                  <h2 className="mt-1 text-xl font-semibold leading-tight">{sermon.title}</h2>
                  {sermon.scripture && (
                    <p className="mt-2 text-sm font-medium text-gold">{sermon.scripture}</p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    Atualizada em{" "}
                    {format(new Date(sermon.updated_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                </div>
                {sermon.content ? (
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {sermon.content}
                  </p>
                ) : (
                  <p className="mt-4 text-sm italic text-muted-foreground">
                    Este esboço ainda não tem texto.
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-2 pt-1">
                  <Button asChild className="min-h-11">
                    <Link to="/mensagens/$sermonId/pulpito" params={{ sermonId: sermon.id }}>
                      <BookOpenText /> Abrir no púlpito
                    </Link>
                  </Button>
                  <Button variant="outline" className="min-h-11" onClick={() => openEdit(sermon)}>
                    <Pencil /> Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 text-muted-foreground"
                    aria-label={`Excluir ${sermon.title}`}
                    title="Excluir mensagem"
                    onClick={() => setDeleting(sermon)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-border px-5 py-12 text-center">
          <BookOpenText className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold">
            {q ? "Nenhuma mensagem encontrada" : "Seu caderno está vazio"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {q
              ? "Tente buscar por outra palavra ou limpe a busca."
              : "Crie sua primeira mensagem e deixe o esboço pronto para o próximo púlpito."}
          </p>
          {q ? (
            <Button
              variant="outline"
              className="mt-5 min-h-11"
              onClick={() => void navigate({ to: ".", search: {}, replace: true })}
            >
              Limpar busca
            </Button>
          ) : (
            <Button className="mt-5 min-h-11" onClick={openNew}>
              <Plus /> Criar primeira mensagem
            </Button>
          )}
        </div>
      )}

      {hasNextPage && (
        <div className="mt-6 text-center">
          <Button
            variant="outline"
            className="min-h-11"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            {isFetchingNextPage ? <Loader2 className="animate-spin" /> : <ChevronDown />}
            Carregar mais mensagens
          </Button>
        </div>
      )}

      <SermonFormDialog open={formOpen} onOpenChange={setFormOpen} sermon={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && !deleteMutation.isPending && setDeleting(null)}
        title={`Excluir "${deleting?.title ?? "esta mensagem"}"?`}
        description="O título, o tema e todo o esboço serão apagados da sua conta. Esta ação não pode ser desfeita."
        confirmLabel={deleteMutation.isPending ? "Excluindo…" : "Excluir mensagem"}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
