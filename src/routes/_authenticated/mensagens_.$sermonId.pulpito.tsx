import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import {
  BookOpenText,
  Clock3,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  Timer,
  Volume2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { pageHead } from "@/lib/head";
import { sermonQuery, songsQuery } from "@/lib/library";
import { usePlayer } from "@/lib/player";
import { clampPulpitFontSize, formatPulpitDuration } from "@/lib/sermons";

export const Route = createFileRoute("/_authenticated/mensagens_/$sermonId/pulpito")({
  loader: async ({ context, params }) => {
    const sermon = await context.queryClient.ensureQueryData(sermonQuery(params.sermonId));
    if (!sermon) throw notFound();
    await context.queryClient.ensureQueryData(songsQuery);
  },
  head: () =>
    pageHead(
      "Modo Púlpito",
      "Leitura da mensagem em tela limpa, com cronômetro e fundo de oração.",
    ),
  component: PulpitPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function PulpitPage() {
  const { sermonId } = Route.useParams();
  const { data: sermon } = useSuspenseQuery(sermonQuery(sermonId));
  const { data: songs } = useSuspenseQuery(songsQuery);
  const player = usePlayer();
  const [fontSize, setFontSize] = useState(30);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [elapsed, setElapsed] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const startedAtRef = useRef(Date.now());
  const [wakeActive, setWakeActive] = useState(false);
  const [wakeSupported, setWakeSupported] = useState(true);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    setTimerRunning(!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
      if (timerRunning) setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const requestWakeLock = useCallback(async () => {
    if (wakeLockRef.current) return;
    if (!("wakeLock" in navigator)) {
      setWakeSupported(false);
      return;
    }
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      if (!mountedRef.current || wakeLockRef.current) {
        void sentinel.release();
        return;
      }
      wakeLockRef.current = sentinel;
      setWakeActive(true);
      sentinel.addEventListener("release", () => {
        if (wakeLockRef.current !== sentinel) return;
        wakeLockRef.current = null;
        if (mountedRef.current) setWakeActive(false);
      });
    } catch {
      if (mountedRef.current) setWakeActive(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void requestWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === "visible" && !wakeLockRef.current) void requestWakeLock();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mountedRef.current = false;
      document.removeEventListener("visibilitychange", onVisibility);
      if (wakeLockRef.current) void wakeLockRef.current.release();
      wakeLockRef.current = null;
    };
  }, [requestWakeLock]);

  if (!sermon) return <RouteNotFound />;
  const backgrounds = songs.filter((song) => song.backing_path);
  const toggleTimer = () => {
    if (!timerRunning) startedAtRef.current = Date.now() - elapsed * 1000;
    setTimerRunning((running) => !running);
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-lg">
        <div className="mx-auto max-w-5xl px-4 py-3 md:px-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <BookOpenText className="size-5 shrink-0 text-gold" aria-hidden="true" />
              <span className="font-semibold text-foreground">Modo Púlpito</span>
            </div>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label="Sair do Modo Púlpito"
              title="Sair do púlpito"
            >
              <Link to="/mensagens">
                <X />
              </Link>
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Diminuir letra"
              title="Diminuir letra"
              disabled={fontSize <= 20}
              onClick={() => setFontSize((size) => clampPulpitFontSize(size - 2))}
            >
              <Minus />
            </Button>
            <span
              className="min-w-14 text-center text-sm font-semibold"
              aria-label="Tamanho da letra"
            >
              {fontSize}px
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Aumentar letra"
              title="Aumentar letra"
              disabled={fontSize >= 64}
              onClick={() => setFontSize((size) => clampPulpitFontSize(size + 2))}
            >
              <Plus />
            </Button>
            <div className="flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm tabular-nums">
              <Clock3 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <time aria-label="Hora atual">
                {new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(
                  now,
                )}
              </time>
            </div>
            <div className="flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm tabular-nums">
              <Timer className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <time aria-label="Tempo de mensagem">{formatPulpitDuration(elapsed)}</time>
            </div>
            <Button variant="outline" className="min-h-11" onClick={toggleTimer}>
              {timerRunning ? <Pause /> : <Play />}
              {timerRunning ? "Pausar cronômetro" : "Retomar cronômetro"}
            </Button>
            <Button
              variant="ghost"
              className="min-h-11 text-xs text-muted-foreground"
              disabled={!wakeSupported || wakeActive}
              onClick={() => void requestWakeLock()}
              title={
                wakeSupported
                  ? "Impedir que a tela bloqueie durante a leitura"
                  : "Este navegador não oferece esse recurso"
              }
            >
              {wakeSupported
                ? wakeActive
                  ? "Tela mantida ativa"
                  : "Ativar tela sempre ligada"
                : "Tela ativa não disponível"}
            </Button>
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-12">
        {sermon.theme && (
          <p className="text-sm font-bold uppercase tracking-widest text-tone-blue">
            {sermon.theme}
          </p>
        )}
        <h1 className="mt-2 text-3xl font-bold leading-tight md:text-5xl">{sermon.title}</h1>
        {sermon.scripture && (
          <p className="mt-4 text-xl font-semibold text-gold md:text-2xl">{sermon.scripture}</p>
        )}
        <div
          className="mt-10 whitespace-pre-wrap font-medium leading-[1.75]"
          style={{ fontSize: `${fontSize}px` }}
          data-testid="pulpit-content"
        >
          {sermon.content || "Este esboço ainda não tem texto."}
        </div>
      </article>

      <footer className="sticky bottom-0 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-lg">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
          <Button className="min-h-12" onClick={() => setPickerOpen(true)}>
            <Music2 /> Fundo de oração
          </Button>
          {player.current && player.variant === "fundo" && (
            <>
              <p className="min-w-0 flex-1 text-sm text-muted-foreground" role="status">
                Fundo selecionado:{" "}
                <strong className="text-foreground">{player.current.title}</strong>
              </p>
              <Button
                variant="outline"
                className="min-h-12"
                onClick={player.fadeOutForPrayer}
                disabled={player.fading}
              >
                <Volume2 /> {player.fading ? "Reduzindo o volume…" : "Encerrar fundo com fade"}
              </Button>
            </>
          )}
        </div>
      </footer>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Escolha o fundo de oração</DialogTitle>
            <DialogDescription>
              A reprodução começa somente depois da sua escolha, usando a versão instrumental.
            </DialogDescription>
          </DialogHeader>
          {backgrounds.length > 0 ? (
            <ul className="grid gap-2">
              {backgrounds.map((song) => (
                <li key={song.id}>
                  <Button
                    variant="secondary"
                    className="min-h-12 w-full justify-start text-left"
                    onClick={() => {
                      player.playQueue([song], 0, null, "fundo");
                      setPickerOpen(false);
                    }}
                  >
                    <Music2 className="shrink-0" />
                    <span className="min-w-0">
                      {song.title}
                      <span className="block text-xs text-muted-foreground">
                        {song.artist || "Instrumental"}
                      </span>
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-5 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhuma música da biblioteca tem fundo instrumental enviado.
              </p>
              <Button asChild variant="outline" className="mt-4 min-h-11">
                <Link to="/biblioteca">Abrir biblioteca</Link>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
