import { Link } from "@tanstack/react-router";
import { Loader2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";

import { usePlayer, useProgress } from "@/lib/player";

import { VariantToggle } from "./variant-toggle";

function MiniProgress() {
  const { currentTime, duration } = useProgress();
  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  return (
    <div className="h-1 w-full bg-muted">
      <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function MiniPlayer() {
  const p = usePlayer();
  const song = p.current ?? p.prayerBackground;
  if (!song || p.miniPlayerHidden) return null;
  const round =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent";
  return (
    <div
      role="region"
      aria-label="Player"
      className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] max-h-40 overflow-y-auto z-40 border-t border-border bg-card/95 backdrop-blur-lg lg:bottom-0"
    >
      {p.current && <MiniProgress />}
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 md:px-6">
        <div className="flex min-w-0 items-start gap-2">
        <Link to="/tocando" className="min-w-0 flex-1">
          <p className="line-clamp-2 [overflow-wrap:anywhere] text-sm font-semibold">{song.title}</p>
          <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs text-muted-foreground">
            {p.prayerBackground ? `${p.prayerBackground.title} · ${p.current ? "Roteiro em pausa" : "Fundo rápido"}` : p.variant === "refrao" ? "Refrão" : p.variant === "fundo" ? "Fundo instrumental" : song.artist || "Com voz"}
          </p>
        </Link>
        <button
          type="button"
          onClick={p.closeMiniPlayer}
          aria-label="Pausar e fechar player"
          title="Pausar e fechar player"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        </div>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1">
          {!p.prayerBackground && <VariantToggle size="sm" />}
          <button type="button" className={`${round} hidden sm:inline-flex`} disabled={!p.current} onClick={p.prev} aria-label="Música anterior">
            <SkipBack className="size-5" />
          </button>
          <button
            type="button"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
            onClick={p.toggle}
            aria-label={p.prayerBackground ? (p.current ? "Voltar ao roteiro" : "Encerrar fundo") : p.isPlaying ? "Pausar" : "Tocar"}
          >
            {p.loading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : p.isPlaying ? (
              <Pause className="size-5" />
            ) : (
              <Play className="size-5" />
            )}
          </button>
          <button type="button" className={round} disabled={!p.current} onClick={p.next} aria-label="Próxima música">
            <SkipForward className="size-5" />
          </button>
          <button
            type="button"
            className={`${round} hidden md:inline-flex`}
            onClick={p.toggleMute}
            aria-label={p.muted ? "Ativar som" : "Silenciar"}
          >
            {p.muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
