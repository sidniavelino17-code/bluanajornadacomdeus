import { Link, Outlet, createFileRoute, redirect, useLocation } from "@tanstack/react-router";
import { BookOpen, CalendarDays, Disc3, Library, NotebookPen, Settings, BookHeart } from "lucide-react";

import { Logo } from "@/components/brand";
import { MiniPlayer } from "@/components/mini-player";
import { supabase } from "@/integrations/supabase/client";
import { RecorderProvider } from "@/lib/recorder";
import { PlayerProvider } from "@/lib/player";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { userEmail: data.user.email ?? "" };
  },
  component: AppLayout,
});

const NAV = [
  { to: "/", label: "Reuniões", icon: CalendarDays, exact: true },
  { to: "/biblioteca", label: "Biblioteca", icon: Library, exact: false },
  { to: "/tocando", label: "Tocando", icon: Disc3, exact: false },
  { to: "/mensagens", label: "Palavra", icon: NotebookPen, exact: false },
  { to: "/biblia", label: "Bíblia", icon: BookOpen, exact: false },
  { to: "/diario", label: "Diário", icon: BookHeart, exact: false },
  { to: "/ajustes", label: "Ajustes", icon: Settings, exact: false },
] as const;

function AppLayout() {
  const { pathname } = useLocation();
  const pulpit = /^\/mensagens\/[^/]+\/pulpito\/?$/.test(pathname);
  return (
    <PlayerProvider>
      <RecorderProvider>
        <div className="min-h-dvh">
          <header
            className={
              pulpit
                ? "hidden"
                : "sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-lg"
            }
          >
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
              <Link to="/" className="flex items-center gap-2.5">
                <Logo className="size-10 rounded-lg" />
                <span className="font-display text-lg font-bold">Bluana</span>
              </Link>
              <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    activeOptions={{ exact: item.exact }}
                    className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                    activeProps={{ className: "bg-secondary text-foreground" }}
                  >
                    <item.icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>

          <main
            className={pulpit ? "min-h-dvh" : "mx-auto max-w-6xl px-4 pb-64 pt-6 md:px-6 md:pb-44"}
          >
            <Outlet />
          </main>

          {!pulpit && pathname !== "/tocando" && <MiniPlayer />}

          <nav
            aria-label="Navegação"
            className={
              pulpit
                ? "hidden"
                : "fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-6 border-t border-border bg-background/95 backdrop-blur-lg md:hidden"
            }
          >
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.exact }}
                className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground"
                activeProps={{ className: "text-primary" }}
              >
                <item.icon className="size-5" aria-hidden="true" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </RecorderProvider>
    </PlayerProvider>
  );
}
