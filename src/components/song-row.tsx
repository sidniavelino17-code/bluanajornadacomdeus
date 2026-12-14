import { ChevronDown, ChevronUp, Download, MoreVertical, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadAudio, type Song } from "@/lib/library";
import { usePlayer } from "@/lib/player";
import { cn } from "@/lib/utils";

interface Props {
  song: Song;
  number: number | null;
  active: boolean;
  onPlay: () => void;
  onUp: (() => void) | null;
  onDown: (() => void) | null;
  onEdit: () => void;
  onRemove: () => void;
  removeLabel: string;
}

export function SongRow({ song, number, active, onPlay, onUp, onDown, onEdit, onRemove, removeLabel }: Props) {
  const player = usePlayer();
  const playingNow = active && player.isPlaying;
  const hasAudio = !!song.audio_path || !!song.backing_path || !!song.chorus_path;
  return (
    <li
      className={cn(
        "grid items-center gap-3 rounded-xl border border-transparent px-2 py-2 transition-colors",
        (onUp || onDown) ? "grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-[auto_minmax(0,1fr)_auto]",
        active ? "border-primary/40 bg-primary/10" : "hover:bg-accent/50",
      )}
    >
      <button
        type="button"
        onClick={playingNow ? player.pause : onPlay}
        disabled={!hasAudio}
        aria-label={playingNow ? `Pausar ${song.title}` : `Tocar ${song.title}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        {playingNow ? <Pause className="size-5" /> : <Play className="size-5" />}
      </button>
      <div className="min-w-0">
        <p className="whitespace-normal [overflow-wrap:anywhere] font-semibold">
          {number !== null && <span className="mr-2 text-muted-foreground tabular-nums">{number}.</span>}
          {song.title}
        </p>
        <p className="whitespace-normal [overflow-wrap:anywhere] text-xs text-muted-foreground">
          {[song.artist, song.backing_path ? "com fundo" : null, song.chorus_path ? "com refrão" : null, hasAudio ? null : "sem áudio"]
            .filter(Boolean)
            .join(" · ") || "—"}
        </p>
      </div>
      <div className={cn("flex flex-wrap items-center justify-end", (onUp || onDown) && "col-start-2 sm:col-start-auto")}>
        {(onUp || onDown) && (
          <>
            <Button variant="ghost" size="icon" disabled={!onUp} onClick={onUp ?? undefined} aria-label={`Subir ${song.title}`}>
              <ChevronUp />
            </Button>
            <Button variant="ghost" size="icon" disabled={!onDown} onClick={onDown ?? undefined} aria-label={`Descer ${song.title}`}>
              <ChevronDown />
            </Button>
          </>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Mais opções de ${song.title}`}>
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil /> Editar informações
            </DropdownMenuItem>
            {([
              { id: "voz", label: "Baixar música", path: song.audio_path },
              { id: "fundo", label: "Baixar fundo", path: song.backing_path },
              { id: "refrao", label: "Baixar refrão", path: song.chorus_path },
            ] as const).map((item) => (
              <DropdownMenuItem key={item.id} disabled={!item.path} onSelect={() => {
                void downloadAudio(song, item.id).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Não foi possível baixar."));
              }}>
                <Download /> {item.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onSelect={onRemove} className="text-destructive focus:text-destructive">
              <Trash2 /> {removeLabel}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
