import { pendingKey, ticketPattern } from "@/lib/audio-inbox";
import { DashboardContext, useDashboardState } from "@/components/dashboard";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { PartyPopper, Menu } from "lucide-react";
import { useState } from "react";
import {StudioProvider,useStudio} from "@/components/studio-store";
import { Appearance, useLook } from "@/components/appearance";
import { Link, Outlet, createFileRoute, redirect, useLocation } from "@tanstack/react-router";
import { BookOpen, BookOpenText, CalendarDays, Disc3, Home, Library, NotebookPen, Settings, Sparkles } from "lucide-react";

import { Logo } from "@/components/brand";
import mascotBase64 from "@/assets/mascote-bluana.webp.b64?raw";
import { MiniPlayer } from "@/components/mini-player";
import { supabase } from "@/integrations/supabase/client";
import { RecorderProvider } from "@/lib/recorder";
import { PlayerProvider } from "@/lib/player";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({location}) => {
    let pending = false;
    try {
      const ticket = location.pathname === "/biblioteca" && ticketPattern.exec(location.hash)?.[1];
      if (ticket) sessionStorage.setItem(pendingKey, ticket);
      pending = !!sessionStorage.getItem(pendingKey);
    } catch { /* The library can still use the incoming URL. */ }
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    if (pending && location.pathname === "/") {
      const ticket = sessionStorage.getItem(pendingKey);
      sessionStorage.removeItem(pendingKey);
      throw redirect({ to: "/biblioteca", hash: "entrada-" + ticket });
    }
    return { studioUserId:data.user.id,userEmail: data.user.email ?? "" };
  },
  component: AppLayout,
});

const NAV = [
  { to: "/", label: "Início", icon: Home, exact: true },
  { to: "/agenda", label: "Agenda", icon: CalendarDays, exact: true },
  { to: "/biblioteca", label: "Biblioteca", icon: Library, exact: false },
  { to: "/biblia", label: "Bíblia", icon: BookOpen, exact: false },
  { to: "/dicas-de-fe", label: "Dicas de Fé", icon: BookOpenText, exact: true },
  { to: "/ajustes", label: "Ajustes", icon: Settings, exact: false },
] as const;

const DESKTOP_NAV = [
  ...NAV.slice(0, 5),
  { to: "/tocando", label: "Tocando", icon: Disc3, exact: false },
  { to: "/mensagens", label: "Palavra", icon: NotebookPen, exact: false },
  NAV[5],
];

function AppLayout(){
  const {studioUserId}=Route.useRouteContext();
  return <StudioProvider key={studioUserId} id={studioUserId}><Frame id={studioUserId}/></StudioProvider>
}
const mobile = [
  { to: "/", label: "Início", icon: Home, exact: true },
  { to: "/biblioteca", label: "Música", icon: Library, exact: false },
  { to: "/assistente", label: "Criar", icon: Sparkles, exact: true },
  { to: "/agenda", label: "Reunião", icon: CalendarDays, exact: true },
] as const;

function Frame({id}:{id:string}) {
  const dashboard=useDashboardState(id);
  const {prefs}=dashboard;
  const [more, setMore]=useState(false);
  const {a:{look}}=useStudio();
  const { pathname } = useLocation();
  const {userEmail}=Route.useRouteContext();
  const visual=useLook(userEmail);
  const tabs=visual.look.order.map(i=>NAV[i]).filter(item=>item.to==="/"||item.to==="/ajustes"||!look.hidden.includes(item.to));
  const standard = visual.look.order.join() === "0,1,2,3,4,5";
  const bottom = standard ? mobile.filter(x=>x.to==="/" || !look.hidden.includes(x.to)) : tabs.filter(x=>x.to!=="/ajustes");
  const menu = [...DESKTOP_NAV, {to:"/assistente" as const,label:"Assistente IA",icon:Sparkles,exact:true}, {to:"/dinamicas" as const, label:"Brincadeiras", icon:PartyPopper, exact:true}]
    .filter(x=>x.to==="/" || x.to==="/ajustes" || !look.hidden.includes(x.to));
  const pulpit = /^\/mensagens\/[^/]+\/pulpito\/?$/.test(pathname);
  return (
    <DashboardContext.Provider value={dashboard}>
    <PlayerProvider>
      <RecorderProvider>
        <div data-mode={prefs.mode} className="blu-shell min-h-dvh bg-background">
          <header className={pulpit ? "hidden" : "sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-xl"}>
            <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-3 px-4 md:px-6">
              <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Bluana, início">
                <Logo className="size-11 rounded-full ring-2 ring-primary/30" />
                <span className="min-w-0">
                  <span className="hidden min-[390px]:block font-display text-xl font-bold leading-tight tracking-tight">Bluana</span>
                  <span className="hidden sm:block text-xs text-muted-foreground">Central de reuniões</span>
                </span>
              </Link>
              <nav aria-label="Principal" className="hidden min-w-0 overflow-x-auto whitespace-nowrap items-center lg:flex xl:gap-1 max-xl:[&_svg]:hidden">
                <Link to="/dinamicas" className="inline-flex items-center gap-2 rounded-full px-2 py-2 text-sm font-medium hover:bg-secondary">Brincadeiras</Link>
                <Link to="/assistente" className="inline-flex items-center gap-2 rounded-full px-1.5 py-2 text-sm font-medium xl:px-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                  <Sparkles className="size-4" aria-hidden="true" />Assistente IA
                </Link>
                {(visual.look.order.join() === "0,1,2,3,4,5" ? DESKTOP_NAV : [...tabs, ...DESKTOP_NAV.slice(5,7)]).filter(item=>item.to==="/"||item.to==="/ajustes"||!look.hidden.includes(item.to)).map((item) => (
                  <Link key={item.to} to={item.to} activeOptions={{ exact: item.exact }}
                    className="inline-flex items-center gap-2 rounded-full px-1.5 py-2 text-sm font-medium xl:px-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    activeProps={{ className: "bg-primary/10 text-primary" }}>
                    <item.icon className="size-4" aria-hidden="true" />{look.labels[item.to]||item.label}
                  </Link>
                ))}
              </nav>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <Appearance {...visual} labels={NAV.map(item=>item.label)}/>
                {visual.look.mascot && <div className="bluana-mascot-float relative flex h-14 w-11 items-end justify-center overflow-hidden rounded-xl border border-primary/30 bg-[#071b45]/80 shadow-[0_0_18px_rgba(37,99,235,.22)] sm:h-[3.7rem] sm:w-12" aria-label="Mascote Bluana">
                  <img
                    src={`data:image/webp;base64,${mascotBase64.trim()}`}
                    alt="Mascote Bluana"
                    width="128"
                    height="192"
                    decoding="async"
                    className="h-full w-full object-cover object-top"
                  />
                </div>}
                <Link to="/ajustes" aria-label="Abrir ajustes"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-primary">
                  <Settings className="size-5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </header>

          <main className={pulpit ? "min-h-dvh" : "mx-auto min-w-0 min-h-[calc(100dvh-4.25rem)] max-w-7xl px-4 pb-[calc(15.5rem+env(safe-area-inset-bottom))] pt-5 md:px-6 md:pt-8 lg:pb-44"}>
            <Outlet />
          </main>

          {!pulpit && pathname !== "/tocando" && <MiniPlayer />}

          <nav style={{gridTemplateColumns:"repeat("+(bottom.length+1)+",minmax(0,1fr))"}} aria-label="Navegação inferior"
            className={pulpit ? "hidden" : "fixed inset-x-0 bottom-0 z-40 grid h-[calc(4.5rem+env(safe-area-inset-bottom))] grid-cols-6 border-t border-border/80 bg-background/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"}>
            {bottom.map((item) => (
              <Link key={item.to} to={item.to} activeOptions={{ exact: item.exact }}
                data-create={item.to==="/assistente" || undefined} className="blu-nav-item flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground transition-colors"
                activeProps={{ className: "text-primary" }}>
                <item.icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="max-w-full px-0.5 text-center leading-tight line-clamp-2 [overflow-wrap:anywhere]">{look.labels[item.to]||item.label}</span>
              </Link>
            ))}
            <Dialog open={more} onOpenChange={setMore}>
              <DialogTrigger asChild>
                <button className="blu-nav-item flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground">
                  <Menu className="size-5" />Mais
                </button>
              </DialogTrigger>
              <DialogContent className="max-h-[80dvh] overflow-y-auto">
                <DialogTitle>Mais ferramentas</DialogTitle>
                <DialogDescription>Escolha uma área do BluAna.</DialogDescription>
                <div className="grid grid-cols-2 gap-2">
                  {menu.map(item=><Link key={item.to} to={item.to} onClick={()=>setMore(false)}
                    className="flex min-h-20 min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border bg-card p-2 text-center text-sm font-medium [overflow-wrap:anywhere]">
                    <item.icon className="size-5 text-primary" />{look.labels[item.to]||item.label}
                  </Link>)}
                </div>
              </DialogContent>
            </Dialog>
          </nav>
        </div>
      </RecorderProvider>
    </PlayerProvider>
    </DashboardContext.Provider>
  );
}
