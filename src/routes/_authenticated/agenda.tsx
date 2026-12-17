import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { songsQuery, type Song } from "@/lib/library";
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

function AgendaPage() {
  const { data: songs } = useSuspenseQuery(songsQuery);
  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Programação</p>
      <h1 className="mt-1 text-3xl font-bold md:text-4xl">Agenda de reuniões</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Escolha uma reunião para conferir as músicas, organizar a sequência e preparar cada momento.</p>
      <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MEETINGS.map((meeting) => {
          const count = songsForMeeting(songs, meeting.id).length;
          const fju = meeting.kind === "fju";
          return (
            <li key={meeting.id}>
              <Link to="/reuniao/$meetingId" params={{ meetingId: meeting.id }}
                className={cn("group flex min-h-36 h-full flex-col justify-between rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-glow",
                  fju ? "border-tone-violet/40 hover:border-tone-violet" : "border-border hover:border-primary/60")}>
                <div>
                  <p className={cn("text-xs font-bold uppercase tracking-widest", fju ? "text-tone-violet" : "text-tone-blue")}>{meeting.day}</p>
                  <h2 className="mt-2 text-xl font-semibold leading-tight">{meeting.name}</h2>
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
