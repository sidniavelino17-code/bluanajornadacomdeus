import {useLocalDay} from "@/lib/use-local-day";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ANNUAL_PLAN, BIBLE_BOOKS, chapterKey, completedDays, dayComplete, localDate, passageLabel, planDay, readKeys } from "@/lib/bible";
import { pageHead } from "@/lib/head";
import { bibleQuery, markBibleChapters, saveBibleStart } from "@/lib/library";

export const Route = createFileRoute("/_authenticated/biblia")({
  validateSearch: (s: Record<string, unknown>): { aba?: string; dia?: number; q?: string } => ({
    ...(typeof s["aba"] === "string" ? { aba: s["aba"] } : {}),
    ...(typeof s["dia"] === "number" && Number.isFinite(s["dia"]) ? { dia: s["dia"] } : {}),
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(bibleQuery),
  head: () => pageHead("Bíblia", "Plano de leitura em 365 dias e acompanhamento dos 66 livros da Bíblia."),
  component: BiblePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BiblePage() {
  const { data: progress } = useSuspenseQuery(bibleQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [startInput, setStartInput] = useState(progress.startDate ?? localDate());
  const read = readKeys(progress.chapters);
  const done = completedDays(read);
  const today=useLocalDay();
  const expectedDay = progress.startDate ? planDay(progress.startDate,localDate(today)) : 1;
  const selectedDay = Math.max(1, Math.min(365, Math.floor(search.dia ?? expectedDay)));
  const day = ANNUAL_PLAN[selectedDay - 1] ?? [];
  const isComplete = dayComplete(day, read);
  const checklist = search.aba === "livros";
  const refresh = () => queryClient.invalidateQueries({ queryKey: bibleQuery.queryKey });
  const onError = (error: Error) => toast.error(error.message || "Não foi possível salvar. Tente novamente.");
  const mark = useMutation({ mutationFn: markBibleChapters, onSuccess: refresh, onError });
  const start = useMutation({ mutationFn: saveBibleStart, onSuccess: async () => { await refresh(); toast.success("Data de início salva. Suas marcações foram mantidas."); }, onError });
  const pending = mark.isPending || start.isPending;
  const setDay = (dia: number) => { void navigate({ to: ".", search: { ...search, dia } }); };
  const term = (search.q ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const filteredBooks = BIBLE_BOOKS.filter(b => b.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(term));
  const card = "rounded-2xl border border-border bg-card p-5";

  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <div>
        <p className="mb-2 flex items-center gap-2 text-sm font-medium text-primary"><BookOpen className="size-4 shrink-0" /> Seu tempo com a Palavra</p>
        <h1 className="text-3xl font-bold md:text-4xl">Bíblia</h1>
        <p className="mt-2 text-muted-foreground">Uma leitura por vez, uma caminhada por inteiro.</p>
      </div>

      <section className={card} aria-label="Progresso bíblico">
        <div className="blu-tiles grid gap-4 sm:grid-cols-2">
          <div><p className="text-sm text-muted-foreground">Bíblia completa</p><p className="mt-1 text-2xl font-bold">{Math.floor(read.size / 1189 * 100)}% <span className="text-sm font-normal text-muted-foreground">• {read.size} de 1189 capítulos</span></p></div>
          <div><p className="text-sm text-muted-foreground">Plano anual</p><p className="mt-1 text-2xl font-bold">{done} <span className="text-sm font-normal text-muted-foreground">de 365 dias concluídos</span></p></div>
        </div>
        <progress className="mt-4 h-2 w-full overflow-hidden rounded-full accent-primary" aria-label="Capítulos lidos" value={read.size} max={1189} />
        <p className="mt-2 text-xs text-muted-foreground">Salvo na sua conta. Marcar no plano também marca nos livros, e vice-versa.</p>
        {read.size === 1189 && <p className="mt-3 font-semibold text-primary" role="status">Parabéns! Você concluiu a leitura de toda a Bíblia.</p>}
      </section>

      <nav aria-label="Acompanhamento bíblico" className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary p-1.5">
        <Link to="/biblia" search={{ aba: "plano" }} aria-current={!checklist ? "page" : undefined} className={`flex min-w-0 min-h-12 items-center justify-center gap-2 rounded-xl px-2 py-2 text-center text-sm font-semibold ${!checklist ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}><CalendarDays className="size-4 shrink-0" /> Plano anual</Link>
        <Link to="/biblia" search={{ aba: "livros" }} aria-current={checklist ? "page" : undefined} className={`flex min-w-0 min-h-12 items-center justify-center gap-2 rounded-xl px-2 py-2 text-center text-sm font-semibold ${checklist ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}><BookOpen className="size-4 shrink-0" /> Livros e capítulos</Link>
      </nav>

      {!checklist ? <>
        <section className={card} aria-label="Início do plano">
          <h2 className="text-lg font-semibold">{progress.startDate ? "Seu plano de leitura" : "Comece seu plano anual"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">De Gênesis a Apocalipse, em ordem: 3 ou 4 capítulos por dia durante 365 dias. Você pode começar em qualquer data.</p>
          <form className="mt-4 grid gap-2 sm:flex sm:items-end" onSubmit={e => { e.preventDefault(); start.mutate(startInput); }}>
            <label className="grid gap-2 text-sm font-medium">Data de início<Input type="date" aria-label="Data de início" value={startInput} required onChange={e => setStartInput(e.target.value)} className="h-11 w-full sm:w-48" /></label>
            <Button className="min-h-11" type="submit" disabled={pending}>{start.isPending ? "Salvando…" : progress.startDate ? "Salvar data" : "Começar plano"}</Button>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">Alterar a data não apaga capítulos já lidos. Dias atrasados ficam disponíveis para você continuar no seu ritmo.</p>
        </section>

        <section className={card} aria-label="Leitura do dia">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-medium text-primary">{progress.startDate ? `Dia previsto para hoje: ${expectedDay}` : "Primeira leitura"}</p><Button variant="ghost" size="sm" disabled={pending} onClick={() => setDay(expectedDay)}>Ir para hoje</Button></div>
          <h2 className="mt-3 text-2xl font-bold">Dia {selectedDay} <span className="text-base font-normal text-muted-foreground">de 365</span></h2>
          <p className="mt-2 text-lg font-medium">{passageLabel(day)}</p>
          <div className="mt-4 grid gap-2">
            {day.map(c => <label key={chapterKey(c)} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-secondary px-4 py-2">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" aria-label={`Li ${passageLabel([c])}`} checked={read.has(chapterKey(c))} disabled={pending} onChange={e => mark.mutate({ chapters: [c], read: e.target.checked })} />
              <span className="text-sm">{passageLabel([c])}</span>
            </label>)}
          </div>
          <Button className="mt-4 min-h-12 w-full" variant={isComplete ? "secondary" : "default"} disabled={pending} onClick={() => mark.mutate({ chapters: day, read: !isComplete })}><Check />{mark.isPending ? "Salvando…" : isComplete ? "Desmarcar leitura deste dia" : "Concluir leitura deste dia"}</Button>
          {isComplete && <p className="mt-2 text-center text-sm text-primary" role="status">Leitura concluída!</p>}
          <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Dia anterior" disabled={selectedDay === 1} onClick={() => setDay(selectedDay - 1)}><ChevronLeft /></Button>
            <Select value={String(selectedDay)} onValueChange={value => setDay(Number(value))}>
              <SelectTrigger aria-label="Dia do plano" className="min-h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ANNUAL_PLAN.map((d,i) => <SelectItem key={i} value={String(i+1)}>Dia {i+1}{dayComplete(d,read) ? " • Concluído" : ""} — {passageLabel(d)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" aria-label="Próximo dia" disabled={selectedDay === 365} onClick={() => setDay(selectedDay + 1)}><ChevronRight /></Button>
          </div>
        </section>
      </> : <section className="grid gap-3" aria-label="Livros da Bíblia">
        <div><h2 className="text-xl font-bold">Livros e capítulos</h2><p className="mt-1 text-sm text-muted-foreground">Abra um livro e marque cada capítulo que já leu.</p></div>
        <Input aria-label="Buscar livro da Bíblia" placeholder="Buscar livro, como João ou Salmos" className="h-11" value={search.q ?? ""} onChange={e => { void navigate({ to: ".", search: { ...search, q: e.target.value }, replace: true }); }} />
        {["Antigo Testamento", "Novo Testamento"].map(testament => {
          const books = filteredBooks.filter(b => b.testament === testament);
          return books.length > 0 && <div key={testament} className="grid gap-2"><h3 className="mb-1 mt-3 font-semibold text-muted-foreground">{testament}</h3>
            {books.map(book => {
              const chapters = Array.from({length:book.chapters},(_,i) => ({book_id:book.id,chapter:i+1}));
              const count = chapters.filter(c => read.has(chapterKey(c))).length;
              return <details key={book.id} className="rounded-2xl border border-border bg-card p-4">
                <summary className="cursor-pointer text-base font-semibold">{book.name}<span className="ml-3 text-xs font-normal text-muted-foreground">{count}/{book.chapters} lidos{count === book.chapters ? " • Concluído" : ""}</span></summary>
                <div className="mt-4 grid grid-cols-4 gap-2 min-[390px]:grid-cols-5 sm:grid-cols-8 md:grid-cols-10">
                  {chapters.map(c => <button key={c.chapter} type="button" aria-label={`${book.name} ${c.chapter}`} aria-pressed={read.has(chapterKey(c))} disabled={pending} onClick={() => mark.mutate({ chapters:[c],read:!read.has(chapterKey(c)) })} className={`flex min-h-11 items-center justify-center gap-1 rounded-xl border text-sm font-medium disabled:opacity-50 ${read.has(chapterKey(c)) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-foreground"}`}>{read.has(chapterKey(c)) && <Check className="size-3" />}{c.chapter}</button>)}
                </div>
              </details>;
            })}
          </div>;
        })}
        {filteredBooks.length === 0 && <p className="py-8 text-center text-muted-foreground">Nenhum livro encontrado.</p>}
      </section>}
      <p className="text-center text-xs leading-relaxed text-muted-foreground">Este espaço acompanha sua leitura. Leia as passagens na sua Bíblia; o texto bíblico não está incluído. Você pode continuar ouvindo suas músicas enquanto marca o progresso.</p>
    </div>
  );
}
