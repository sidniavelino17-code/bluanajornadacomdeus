import { useState } from "react";
import {HomeStudio} from "@/components/studio-ui";
import {useStudio} from "@/components/studio-store";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  BookHeart, BookOpen, BookOpenText, CalendarDays, CheckCircle2, ChevronRight, Disc3,
  Library, Mic2, Music2, NotebookPen, PartyPopper, Sparkles,
} from "lucide-react";

import { Logo } from "@/components/brand";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { songsQuery } from "@/lib/library";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(songsQuery),
  head: () => pageHead("Início", "Bluana: organize, prepare e conduza suas reuniões."),
  component: Home,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const shortcuts = [
  { to: "/agenda" as const, label: "Reuniões", detail: "Agenda e programação", icon: CalendarDays, tone: "text-sky-300", glow: "from-sky-500/25" },
  { to: "/biblioteca" as const, label: "Biblioteca", detail: "Músicas cadastradas", icon: Music2, tone: "text-blue-300", glow: "from-blue-500/25" },
  { to: "/tocando" as const, label: "Tocando", detail: "Reprodução musical", icon: Disc3, tone: "text-indigo-300", glow: "from-indigo-500/25" },
  { to: "/mensagens" as const, label: "Palavra", detail: "Roteiros e anotações", icon: NotebookPen, tone: "text-violet-300", glow: "from-violet-500/25" },
  { to: "/biblia" as const, label: "Bíblia", detail: "Leitura e referências", icon: BookOpen, tone: "text-cyan-300", glow: "from-cyan-500/25" },
  { to: "/dicas-de-fe" as const, label: "Dicas de Fé", detail: "50 dicas para a sua fé", icon: BookOpenText, tone: "text-amber-300", glow: "from-amber-500/20" },
  { to: "/dinamicas" as const, label: "Dinâmicas e Brincadeiras", detail: "Quebra-gelo, jogos e dinâmicas bíblicas", icon: PartyPopper, tone: "text-fuchsia-300", glow: "from-fuchsia-500/25" },
];

function Home() {
  const {a:{look}}=useStudio();
  const { data: songs } = useSuspenseQuery(songsQuery);
  const totalMeetingSongs = songs.length;
  const [search, setSearch] = useState("");
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const visibleShortcuts = shortcuts.filter(item => !look.hidden.includes(item.to) && normalize([look.labels[item.to] || item.label, item.label, item.detail].join(" ")).includes(normalize(search)));

  return (
    <div className="blu-home mx-auto max-w-6xl space-y-7 rounded-3xl" style={look.background?{backgroundImage:"linear-gradient(#041129aa,#041129aa),url("+look.background+")",backgroundSize:"cover",backgroundPosition:"center"}:undefined}>
      <div className="blu-home-studio"><HomeStudio first/></div>
      <section className="blu-home-hero relative isolate overflow-hidden rounded-[1.75rem] border border-primary/35 bg-gradient-to-br from-[#071b45] via-[#07132f] to-[#030817] p-6 shadow-[0_18px_60px_-28px_rgba(0,120,255,.55)] sm:p-9">
        <div aria-hidden="true" className="absolute -right-16 -top-24 -z-10 size-80 rounded-full bg-blue-600/25 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-24 left-1/3 -z-10 size-64 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-cyan-300 sm:text-sm">
          <Sparkles className="size-4" /> Bem-vindo ao BluAna — V17
        </div>
        <h1 className="mt-4 max-w-2xl text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
          Tudo em um <span className="bg-gradient-to-r from-sky-300 to-blue-500 bg-clip-text italic text-transparent">só lugar.</span>
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-blue-100/90 sm:text-lg">
          Organize, prepare e conduza suas reuniões com mais praticidade.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to="/agenda" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-blue-950/40 transition-transform hover:-translate-y-0.5">
            Preparar reunião <ChevronRight className="size-4" />
          </Link>
          <Link to="/assistente" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-5 py-2.5 text-sm font-bold text-cyan-100 transition-colors hover:bg-cyan-300/20">
            <Sparkles className="size-4" /> Assistente IA
          </Link>
          <span className="inline-flex items-center gap-2 text-xs text-blue-100/75">
            <Music2 className="size-4" /> {totalMeetingSongs} {totalMeetingSongs === 1 ? "música cadastrada" : "músicas cadastradas"}
          </span>
        </div>
      </section>

      <section className="blu-home-tools" aria-labelledby="areas-title">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Seu espaço de trabalho</p>
            <h2 id="areas-title" className="mt-1 text-xl font-bold sm:text-2xl">Acesse suas ferramentas</h2>
          </div>
        </div>
        <label className="mb-3 block text-sm font-medium">Buscar ferramentas
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Músicas, Bíblia, brincadeiras..." className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 text-base" />
        </label>
        {visibleShortcuts.length === 0 && <p role="status" className="mb-3 text-sm text-muted-foreground">Nenhuma ferramenta encontrada.</p>}
        <div className="blu-tiles grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleShortcuts.map((item) => (
            <Link key={item.to} to={item.to}
              className="group relative flex min-h-32 min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-primary/20 bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-[0_12px_35px_-20px_rgba(0,130,255,.7)] sm:min-h-36 sm:gap-4 sm:p-5">
              <div aria-hidden="true" className={cn("absolute inset-0 bg-gradient-to-br to-transparent opacity-70", item.glow)} />
              <span className={cn("relative inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-background/60 sm:size-14", item.tone)}>
                <item.icon className="size-7 sm:size-8" aria-hidden="true" />
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block [overflow-wrap:anywhere] text-sm font-bold leading-tight sm:text-lg">{look.labels[item.to]||item.label}</span>
                <span className="mt-1 block [overflow-wrap:anywhere] text-xs leading-snug text-muted-foreground sm:text-sm">{item.detail}</span>
              </span>
              <ChevronRight className="relative size-5 shrink-0 text-primary/80 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          ))}
          {!search.trim() && <div aria-label="Diário espiritual em manutenção" className="relative flex min-h-32 min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-dashed border-violet-400/30 bg-card/70 p-4 opacity-75 sm:min-h-36 sm:gap-4 sm:p-5">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300 sm:size-14">
              <BookHeart className="size-7 sm:size-8" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold sm:text-lg">Diário</span>
              <span className="mt-1 block text-xs leading-snug text-muted-foreground sm:text-sm">Registros pessoais</span>
              <span className="mt-2 inline-flex rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-300">Em manutenção</span>
            </span>
          </div>}
        </div>
      </section>

      <section className="blu-home-quick" aria-labelledby="quick-title">
        <div className="mb-3 flex items-center gap-2">
          <Mic2 className="size-5 text-cyan-300" />
          <h2 id="quick-title" className="text-lg font-bold sm:text-xl">Acesso rápido</h2>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Link to="/agenda" className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card px-2 py-4 text-center transition-colors hover:border-primary/50 hover:bg-secondary">
            <CalendarDays className="size-7 text-sky-300" /><span className="text-xs font-semibold sm:text-sm">Agenda</span>
          </Link>
          <Link to="/biblioteca" className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card px-2 py-4 text-center transition-colors hover:border-primary/50 hover:bg-secondary">
            <Library className="size-7 text-blue-300" /><span className="text-xs font-semibold sm:text-sm">Biblioteca</span>
          </Link>
          <Link to="/tocando" className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card px-2 py-4 text-center transition-colors hover:border-primary/50 hover:bg-secondary">
            <Disc3 className="size-7 text-indigo-300" /><span className="text-xs font-semibold sm:text-sm">Player</span>
          </Link>
        </div>
      </section>

      <section className="blu-home-prepare overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-r from-card via-card to-blue-950/50 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><CheckCircle2 className="size-7" /></span>
          <div className="min-w-0">
            <h2 className="font-bold">Prepare sua próxima reunião</h2>
            <p className="mt-1 text-sm text-muted-foreground">Consulte a programação, confira as músicas e organize cada momento com antecedência.</p>
          </div>
        </div>
        <Link to="/agenda" className="mt-4 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 sm:mt-0">
          Ver agenda <ChevronRight className="size-4" />
        </Link>
      </section>
      <div className="blu-home-extra"><HomeStudio/></div>
      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted-foreground">
        <Logo className="size-5 rounded-full" /> Bluana · Central de reuniões
      </div>
    </div>
  );
}
