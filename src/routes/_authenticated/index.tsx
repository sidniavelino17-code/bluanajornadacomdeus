import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { songsQuery } from "@/lib/library";
import { MEETINGS, songsForMeeting } from "@/lib/meetings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(songsQuery),
  head: () => pageHead("Reuniões", "Escolha a reunião e abra sua área musical."),
  component: Home,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Home() {
  const { data: songs } = useSuspenseQuery(songsQuery);
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-widest text-gold">Central musical</p>
      <h1 className="mt-1 text-3xl font-bold md:text-4xl">Reuniões da semana</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">
        Abra a reunião para ver apenas as músicas dela, organizar cada momento e tocar.
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MEETINGS.map((m) => {
          const count = songsForMeeting(songs, m.id).length;
          const fju = m.kind === "fju";
          return (
            <li key={m.id}>
              <Link
                to="/reuniao/$meetingId"
                params={{ meetingId: m.id }}
                className={cn(
                  "group flex h-full min-h-32 flex-col justify-between rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-glow",
                  fju ? "border-tone-violet/40 hover:border-tone-violet" : "border-border hover:border-primary/60",
                )}
              >
                <div>
                  <p className={cn("text-xs font-bold uppercase tracking-widest", fju ? "text-tone-violet" : "text-tone-blue")}>
                    {m.day}
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold leading-tight">{m.name}</h2>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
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
