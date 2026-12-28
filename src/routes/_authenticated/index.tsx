import { useEffect, useState } from "react";
import { HomeStudio } from "@/components/studio-ui";
import { useStudio } from "@/components/studio-store";
import { useDashboard } from "@/components/dashboard";
import { usePlayer } from "@/lib/player";
import { dayName, modes, layout, move, toggle, type Mode, type Layout, type Widget } from "@/lib/dashboard";
import { MEETINGS } from "@/lib/meetings";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  BookHeart, BookOpen, BookOpenText, CalendarDays, ChevronRight, Disc3,
  ArrowUp, ArrowDown, Music2, NotebookPen, PartyPopper, Sparkles, SlidersHorizontal, Moon,
} from "lucide-react";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { songsQuery } from "@/lib/library";



export const Route = createFileRoute("/_authenticated/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(songsQuery),
  head: () => pageHead("Início", "Bluana: organize, prepare e conduza suas reuniões."),
  component: Home,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const cards = {
  agenda: { to: "/agenda", label: "Reuniões", icon: CalendarDays, detail: "Agenda e roteiros" },
  biblioteca: { to: "/biblioteca", label: "Biblioteca", icon: Music2, detail: "Suas músicas" },
  player: { to: "/tocando", label: "Player", icon: Disc3, detail: "Abrir o player" },
  mensagens: { to: "/mensagens", label: "Palavra", icon: NotebookPen, detail: "Roteiros e anotações" },
  biblia: { to: "/biblia", label: "Bíblia", icon: BookOpen, detail: "Leitura e referências" },
  dicas: { to: "/dicas-de-fe", label: "Dicas de fé", icon: BookOpenText, detail: "50 dicas para a sua fé" },
  dinamicas: { to: "/dinamicas", label: "Brincadeiras", icon: PartyPopper, detail: "Dinâmicas e materiais reserva" },
  criar: { to: "/assistente", label: "Assistente", icon: Sparkles, detail: "Criar e planejar com IA" },
} as const;
const icons = { Reunião: CalendarDays, Música: Music2, Dinâmicas: PartyPopper,
  Espiritual: BookOpen, Criador: Sparkles, Noturno: Moon };

function Home() {
  const { a: { look, items } } = useStudio();
  const { data: songs } = useSuspenseQuery(songsQuery);
  const { prefs, save, failed } = useDashboard();
  const { mode, layouts } = prefs;
  const current = layouts[mode] ?? layout(mode);
  const [editing, edit] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  const today = MEETINGS.filter(m => m.day === dayName(now));
  const player = usePlayer();
  const song = player.prayerBackground ?? player.current;
  const available = current.order.filter(id => !look.hidden.includes(cards[id].to));
  const visible = available.filter(id => !current.hidden.includes(id));
  const title = (id: Widget) => look.labels[cards[id].to] || cards[id].label;
  const detail = (id: Widget) => {
    if (id === "agenda") return today.map(m => m.name).join(" · ") || cards.agenda.detail;
    if (id === "biblioteca") return songs.length === 1 ? "1 música" : songs.length + " músicas";
    if (id === "player" && song) return song.title;
    if (id === "criar" && items.length) return "Estúdio · " + items.length + (items.length === 1 ? " item" : " itens");
    return cards[id].detail;
  };
  const featured = mode === "Música" && !layouts.Música && !song && visible.includes("biblioteca") && visible[0] === "player"
    ? "biblioteca" : visible[0];
  const hour = now.getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  function change(next: Layout) {
    save({ mode, layouts: { ...layouts, [mode]: next } });
  }
  function select(next: Mode) {
    save({ mode: next, layouts });
  }
  const control = "grid size-10 shrink-0 place-items-center rounded-xl border disabled:opacity-30";
  return (
    <div className="blu-home mx-auto max-w-6xl space-y-5 rounded-3xl [overflow-wrap:anywhere]"
      style={look.background ? { backgroundImage: "linear-gradient(#041129aa,#041129aa),url("+look.background+")", backgroundSize:"cover", backgroundPosition:"center" } : undefined}>
      <section className="blu-home-hero blu-focus relative isolate overflow-hidden rounded-[1.75rem] border border-blue-400/30 p-5 text-white sm:p-8">
        <div aria-hidden="true" className="blu-orbit" />
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-cyan-100">
          {greeting} · {now.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"short"})}
        </div>
        <div className="mt-4 text-xs font-bold uppercase tracking-widest text-cyan-300">
          {featured === "agenda" ? "Reunião de hoje" : featured === "player" && song ?
            (player.prayerBackground ? "Fundo rápido" : player.isPlaying ? "Tocando agora" : "Em pausa") : "Modo " + mode}
        </div>
        <h1 className="mt-1 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {featured === "agenda" ? today[0]?.name ?? "Agenda" : featured === "player" && song ? song.title : featured ? title(featured) : "BluAna"}
        </h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {featured === "agenda" && today.length ? today.map((m,i) =>
            <Link key={m.id} to="/reuniao/$meetingId" params={{meetingId:m.id}} search={{aba:"roteiro"}} className="blu-action">
              {i ? m.name : "Abrir roteiro"} <ChevronRight size={16}/>
            </Link>) : featured && <Link className="blu-action" to={cards[featured].to}>
              Abrir {title(featured)} <ChevronRight size={16}/>
            </Link>}
          {song && featured !== "player" && visible.includes("player") && <Link to="/tocando" className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-2xl border border-white/30 bg-black/25 px-3 text-sm">
            <Disc3 size={17} className="shrink-0"/><span className="line-clamp-2">{song.title}</span>
          </Link>}
        </div>
      </section>
      <section className="blu-home-tools space-y-4">
        <div role="group" aria-label="Modo de uso" className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {modes.map(m => {
            const Icon = icons[m];
            return <button key={m} aria-pressed={mode === m} onClick={()=>select(m)}
              className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border bg-card px-1 py-2 text-xs font-semibold aria-pressed:border-primary aria-pressed:bg-primary/15 aria-pressed:text-primary">
              <Icon size={19}/>{m}
            </button>;
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Meu painel · {mode}</h2>
          <button className="flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm" aria-expanded={editing} onClick={()=>edit(!editing)}>
            <SlidersHorizontal size={16}/>{editing ? "Concluir" : "Personalizar"}
          </button>
        </div>
        {failed && <p role="alert">Não foi possível salvar as preferências neste navegador.</p>}
        {editing && <div className="space-y-2 rounded-2xl border bg-card p-3 text-sm">
          <p>Use as setas para escolher o destaque e Largo para ocupar a linha. As escolhas valem para este modo neste navegador.</p>
          {available.map((id,i) => <div key={id} className="flex flex-wrap items-center gap-2 border-b py-2">
            <label className="flex min-h-10 min-w-24 flex-1 items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0" checked={!current.hidden.includes(id)}
                onChange={()=>change({...current,hidden:toggle(current.hidden,id)})}/>{title(id)}
            </label>
            <div className="flex items-center gap-1">
              <button className="h-10 rounded-xl border px-2 aria-pressed:bg-primary/20" aria-label={"Largura total de "+title(id)}
                aria-pressed={current.wide.includes(id)} onClick={()=>change({...current,wide:toggle(current.wide,id)})}>Largo</button>
              {([-1,1] as const).map(dir => <button key={dir} className={control} disabled={!available[i+dir]}
                aria-label={(dir<0?"Subir ":"Descer ")+title(id)}
                onClick={()=>change({...current,order:[...move(available,id,dir),...current.order.filter(k=>!available.includes(k))]})}>
                {dir<0?<ArrowUp size={17}/>:<ArrowDown size={17}/>}
              </button>)}
            </div>
          </div>)}
          <button className="min-h-11 font-semibold text-primary" onClick={()=>change(layout(mode))}>Restaurar este modo</button>
        </div>}
        {!visible.length && <p>Use Personalizar para mostrar widgets ou confira as áreas ocultas no Estúdio.</p>}
        <div className="blu-tiles grid grid-cols-2 gap-3 lg:grid-cols-3">
          {visible.map(id => {
            const item = cards[id];
            return <Link key={id} to={item.to} style={current.wide.includes(id)?{gridColumn:"1 / -1"}:undefined}
              className="blu-widget group relative flex min-h-28 min-w-0 flex-col items-start justify-center gap-2 rounded-2xl border bg-card p-3 transition-colors hover:border-primary sm:p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><item.icon size={20}/></span>
              <span className="min-w-0 max-w-full"><span className="block text-sm font-bold">{title(id)}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{detail(id)}</span></span>
            </Link>;
          })}
        </div>
      </section>
      <section className="blu-home-studio space-y-3"><h2 className="text-lg font-bold">Estúdio e criação</h2><HomeStudio first/></section>
      <div className="blu-home-extra"><HomeStudio/></div>
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><BookHeart size={16}/>Diário · Em manutenção</p>
    </div>
  );
}
