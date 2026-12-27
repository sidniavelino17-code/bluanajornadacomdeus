import { useAgendaLayout } from "@/components/agenda-layout";
import { useQuery } from "@tanstack/react-query";
import { setlistQuery } from "@/lib/library";
import type { Meeting } from "@/lib/meetings";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Music2, Sparkles, PartyPopper, NotebookPen } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { songsQuery } from "@/lib/library";
import { MEETINGS, songsForMeeting } from "@/lib/meetings";
import { useSuspenseQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/agenda")({
  loader: ({ context }) => context.queryClient.ensureQueryData(songsQuery),
  head: () => pageHead("Agenda", "Escolha uma reunião e organize sua programação musical."),
  component: AgendaPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function CompactMeeting({ meeting, today }: { meeting: Meeting; today: boolean }) {
  const { data, isError } = useQuery(setlistQuery(meeting.id));
  return (
    <li>
      <Link to="/reuniao/$meetingId" params={{ meetingId: meeting.id }} search={{ aba: "roteiro" }}
        className={cn("flex items-center gap-3 rounded-2xl border p-4", today ? "border-primary/60 bg-gradient-to-br from-blue-950 to-slate-950 text-white" : "bg-card")}>
        <div className="min-w-0 flex-1">
          <p className={cn("text-xs font-bold", today ? "text-cyan-300" : "text-primary")}>{today && "Hoje · "}{meeting.day}</p>
          <h2 className="my-1 [overflow-wrap:anywhere] font-bold">{meeting.name}</h2>
          <p className="text-xs opacity-80">{data ? (data.length ? data.length + (data.length === 1 ? " faixa no roteiro" : " faixas no roteiro") : "Montar roteiro") : isError ? "Abrir roteiro" : "Carregando…"}</p>
        </div>
        <ChevronRight className="size-5 shrink-0" aria-hidden />
      </Link>
    </li>
  );
}

function MeetingTools() {
  const tools = [
    { to: "/biblioteca", label: "Músicas", icon: Music2 },
    { to: "/mensagens", label: "Palavra", icon: NotebookPen },
    { to: "/dinamicas", label: "Dinâmicas", icon: PartyPopper },
    { to: "/assistente", label: "Assistente", icon: Sparkles },
  ] as const;
  return <section aria-label="Ferramentas de reunião" className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {tools.map(item => <Link key={item.to} to={item.to} className="flex min-h-16 min-w-0 items-center gap-2 rounded-xl border border-border bg-card p-3 text-sm font-semibold hover:border-primary">
      <item.icon className="size-5 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 [overflow-wrap:anywhere]">{item.label}</span>
    </Link>)}
  </section>;
}

function AgendaPage() {
  const { simple, toggle } = useAgendaLayout();
  const day = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"][new Date().getDay()];
  const { data: songs } = useSuspenseQuery(songsQuery);
  if (simple) return (
    <div className="mx-auto max-w-3xl">
      {toggle}
      <h1 className="mb-5 text-3xl font-bold">Central de reuniões</h1>
      <MeetingTools />
      <ul className="grid gap-3 sm:grid-cols-2">
        {[...MEETINGS].sort((a,b) => Number(b.day === day) - Number(a.day === day)).map(meeting =>
          <CompactMeeting key={meeting.id} meeting={meeting} today={meeting.day === day} />)}
      </ul>
    </div>
  );
  return (
    <div className="mx-auto max-w-5xl">
      {toggle}
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Programação</p>
      <h1 className="mt-1 text-3xl font-bold md:text-4xl">Central de reuniões</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Escolha uma reunião para conferir as músicas, organizar a sequência e preparar cada momento.</p>
      <MeetingTools />
      <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...MEETINGS].sort((a,b) => Number(b.day === day) - Number(a.day === day)).map((meeting) => {
          const count = songsForMeeting(songs, meeting.id).length;
          const fju = meeting.kind === "fju";
          return (
            <li key={meeting.id}>
              <Link to="/reuniao/$meetingId" params={{ meetingId: meeting.id }}
                className={cn("group flex min-w-0 min-h-36 h-full flex-col justify-between rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-glow",
                  fju ? "border-tone-violet/40 hover:border-tone-violet" : "border-border hover:border-primary/60")}>
                <div>
                  <p className={cn("text-xs font-bold uppercase tracking-widest", fju ? "text-tone-violet" : "text-tone-blue")}>{meeting.day === day && "Hoje · "}{meeting.day}</p>
                  <h2 className="mt-2 [overflow-wrap:anywhere] text-xl font-semibold leading-tight">{meeting.name}</h2>
                </div>
                <div className="mt-5 flex items-center justify-between text-sm text-muted-foreground">
                  <span>{count === 1 ? "1 música" : `${count} músicas`}</span>
                  <ChevronRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
