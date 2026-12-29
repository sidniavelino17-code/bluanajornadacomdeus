import {PlayerParts} from "@/components/part-buttons";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AArrowDown,
  AArrowUp,
  ArrowRight,
  HandHeart,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { LiveLyrics } from "@/components/lyric-reader";
import { read, save } from "@/lib/lyric-sheet";
import { PrayerShortcuts } from '@/components/prayer-shortcuts';
import { RouteError, RouteNotFound } from '@/components/route-states';
import { prayerBackgroundsQuery } from '@/lib/library';
import { isPrayerSong } from '@/lib/prayer-backgrounds';
import { SeekBar } from "@/components/seek-bar";
import { SongFormDialog } from "@/components/song-form-dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { VariantToggle } from "@/components/variant-toggle";
import { pageHead } from "@/lib/head";
import { getMeeting, meetingStageLabel, isIndependentCategory } from "@/lib/meetings";
import { usePlayer } from "@/lib/player";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tocando")({
  loader: ({ context }) => context.queryClient.ensureQueryData(prayerBackgroundsQuery),
  head: () => pageHead("Tocando agora", "Música, fundo, refrão e letra, com controle de repetição e retorno ao fundo."),
  component: NowPlaying,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const FONT_KEY = "bluana:letra";

function NowPlaying() {
  const p = usePlayer();
  const {userEmail,studioUserId} = Route.useRouteContext();
  const [fontSize, setFontSize] = useState(20);
  const [live, setLive] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const saved = Number(read(FONT_KEY));
    if (saved >= 14 && saved <= 44) setFontSize(saved);
  }, []);

  const changeFont = (delta: number) => {
    const next = Math.min(44, Math.max(14, fontSize + delta));
    setFontSize(next);
    save(FONT_KEY, String(next));
  };

  if (!p.current) {
    return (
      <div className="mx-auto max-w-md py-6 text-center">
        <h1 className="text-2xl [overflow-wrap:anywhere] font-bold">{p.prayerBackground?.title ?? "Nada tocando agora"}</h1>
        <p className="mt-2 text-muted-foreground">Abra uma reunião e toque uma música para ela aparecer aqui.</p>
        <PrayerShortcuts meetingId={null} />
        <Button asChild className="mt-6 min-h-11">
          <Link to="/agenda">Ver agenda de reuniões</Link>
        </Button>
      </div>
    );
  }

  const song = p.current;
  const independent = isPrayerSong(song);
  const meeting = p.meetingId ? getMeeting(p.meetingId) : undefined;
  const iconBtn =
    "inline-flex size-12 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent";

  return (
    <div className={cn("grid gap-6", !live && "lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]")}>
      <section aria-label="Controles" className="min-w-0 rounded-3xl border border-border bg-card p-5 lg:sticky lg:top-20 lg:self-start">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            {meeting && <p className="whitespace-normal [overflow-wrap:anywhere] text-xs font-bold uppercase tracking-widest text-gold">{meeting.name}</p>}
            <h1 className="mt-1 text-2xl font-bold leading-tight md:text-3xl">{song.title}</h1>
            <p className="mt-1 whitespace-normal [overflow-wrap:anywhere] text-muted-foreground">{song.artist || "—"}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setLive((v) => !v)} aria-pressed={live}>
            {live ? <Minimize2 /> : <Maximize2 />}
            {live ? "Sair do modo reunião" : "Modo reunião"}
          </Button>
        </div>

        <PrayerShortcuts meetingId={p.meetingId} live={live} />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {!live && (
            <button type="button" className={cn(iconBtn, p.shuffle && "text-primary")} onClick={p.toggleShuffle} aria-pressed={p.shuffle} aria-label="Reprodução aleatória">
              <Shuffle className="size-5" />
            </button>
          )}
          <button type="button" className={cn(iconBtn, live && "size-16")} onClick={p.prev} aria-label="Música anterior">
            <SkipBack className={live ? "size-8" : "size-6"} />
          </button>
          <button
            type="button"
            onClick={p.toggle}
            aria-label={p.prayerBackground ? "Voltar ao roteiro" : p.isPlaying ? "Pausar" : "Tocar"}
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105",
              live ? "size-24" : "size-18",
            )}
          >
            {p.loading ? (
              <Loader2 className="size-8 animate-spin" />
            ) : p.isPlaying ? (
              <Pause className={live ? "size-11" : "size-8"} />
            ) : (
              <Play className={live ? "size-11" : "size-8"} />
            )}
          </button>
          <button type="button" className={cn(iconBtn, live && "size-16")} onClick={p.next} aria-label="Próxima música">
            <SkipForward className={live ? "size-8" : "size-6"} />
          </button>
          {!live && (
            <button
              type="button"
              className={cn(iconBtn, p.repeat !== "off" && "text-primary")}
              onClick={p.cycleRepeat}
              aria-label={p.repeat === "off" ? "Repetição desligada" : p.repeat === "all" ? "Repetir tudo" : "Repetir esta música"}
            >
              {p.repeat === "one" ? <Repeat1 className="size-5" /> : <Repeat className="size-5" />}
            </button>
          )}
        </div>

        <div className="mt-5">
          <SeekBar />
        </div>

        <PlayerParts user={studioUserId} title={song.title} lyrics={song.lyrics??""}/>
        {!p.prayerBackground && (
          <div className="mt-4">
            <VariantToggle size="lg" />
          </div>
        )}

        {!p.prayerBackground && song.chorus_path && (
          <div className="mt-3 rounded-xl border border-border bg-background/40 p-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Quando o refrão acabar</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant={p.chorusEndMode === "loop" ? "default" : "outline"}
                className="min-h-11" aria-pressed={p.chorusEndMode === "loop"}
                onClick={() => p.setChorusEndMode(p.chorusEndMode === "loop" ? "stop" : "loop")}>
                <Repeat /> Repetir refrão
              </Button>
              <Button variant={p.chorusEndMode === "backing" ? "default" : "outline"}
                className="min-h-11" disabled={!song.backing_path} aria-pressed={p.chorusEndMode === "backing"}
                onClick={() => p.setChorusEndMode(p.chorusEndMode === "backing" ? "stop" : "backing")}>
                <ArrowRight /> Voltar ao fundo
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground" role="status">
              {p.chorusEndMode === "loop" ? "O refrão vai repetir até você mudar de versão ou desligar a repetição."
                : p.chorusEndMode === "backing" ? "Ao terminar o refrão, o fundo volta ao ponto anterior da música."
                : "Sem opção ativada, o refrão toca uma vez e para, sem avançar a fila."}
              {!song.backing_path && " Envie um fundo para habilitar o retorno."}
            </p>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" className="min-h-12" onClick={p.pause}>
            <Pause /> Pausa imediata
          </Button>
          <Button variant={p.muted ? "destructive" : "secondary"} className="min-h-12" onClick={p.toggleMute} aria-pressed={p.muted}>
            {p.muted ? <VolumeX /> : <Volume2 />}
            {p.muted ? "Ativar som" : "Silenciar"}
          </Button>
        </div>

        <Button
          variant={p.fading ? "default" : "outline"}
          className="mt-2 min-h-12 w-full border-gold/40"
          disabled={!p.isPlaying}
          onClick={p.fading ? p.cancelFade : p.fadeOutForPrayer}
          aria-pressed={p.fading}
        >
          <HandHeart className={p.fading ? undefined : "text-gold"} />
          {p.fading ? "Baixando o volume… toque para cancelar" : "Baixar para oração (5 s)"}
        </Button>

        {!live && (
          <>
            <div className="mt-5 flex items-center gap-3">
              <Volume2 className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <Slider aria-label="Volume" min={0} max={100} step={1} value={[Math.round(p.volume * 100)]} onValueChange={(v) => p.setVolume((v[0] ?? 0) / 100)} />
            </div>

          </>
        )}

            <div className="mt-6">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{p.queue.every(q=>isIndependentCategory(q.category)) ? "Reprodução separada" : "Roteiro · fila de reprodução"}</h2>
              {p.prayerBackground && <p role="status" className="mt-2 text-sm text-muted-foreground">Fundo rápido tocando. Sua sequência permanece aqui.</p>}
              <ol className="mt-2 grid max-h-64 gap-1 overflow-y-auto">
                {p.queue.map((q, i) => (
                  <li key={`${q.id}-${i}`} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5", i === p.index && "bg-primary/15")}>
                    <button type="button" className="min-w-0 text-left" onClick={() => p.jumpTo(i)} aria-label={`Tocar ${q.title} da fila`}>
                      <span className="block text-xs text-muted-foreground">{meetingStageLabel(meeting,q.category)}</span>
                      <span className="block whitespace-normal [overflow-wrap:anywhere] text-sm font-medium">
                        <span className="mr-2 tabular-nums text-muted-foreground">{!isIndependentCategory(q.category) && `${i + 1}.`}</span>
                        {q.title}
                      </span>
                    </button>
                    {i !== p.index && (
                      <button type="button" className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent" onClick={() => p.removeFromQueue(i)} aria-label={`Tirar ${q.title} da fila`}>
                        <X className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            </div>
      </section>

      {!independent && <section aria-label="Letra" className="min-w-0 rounded-3xl border border-border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Letra</h2>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => changeFont(-2)} aria-label="Diminuir letra">
              <AArrowDown />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => changeFont(2)} aria-label="Aumentar letra">
              <AArrowUp />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil /> Cadastro
            </Button>
          </div>
        </div>
        <LiveLyrics song={song} version={p.variant} email={userEmail} fontSize={fontSize} />
        {song.notes && <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">{song.notes}</p>}
      </section>}

      {!independent && <SongFormDialog open={editing} onOpenChange={setEditing} song={song} defaults={null} onSaved={null} />}
    </div>
  );
}
