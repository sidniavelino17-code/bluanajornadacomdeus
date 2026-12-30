import type {CatalogDraft} from "@/lib/catalog-draft";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Upload, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MAX_AUDIO_MB, saveSong, type FileChoice, type Song } from "@/lib/library";
import { LYRIC_MARKERS } from "@/lib/lyrics";
import { ALL_CATEGORIES, LIBRARY_MEETINGS as MEETINGS } from "@/lib/meetings";
import { usePlayer } from "@/lib/player";

interface Props {
  draft?: CatalogDraft;
  received?: { file: File; title: string; variant: "voz" | "fundo" | "refrao" };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  song: Song | null;
  defaults: { meetings: string[]; category: string } | null;
  onSaved: ((song: Song) => void) | null;
}

export function SongFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        {props.open && <SongForm key={props.song?.id ?? "new"} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function FileField({
  label,
  hint,
  hasExisting,
  choice,
  onChange,
}: {
  label: string;
  hint: string;
  hasExisting: boolean;
  choice: FileChoice;
  onChange: (choice: FileChoice) => void;
}) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const saved = choice === "keep" && hasExisting;
  const picked = choice instanceof File ? choice : null;
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <Label htmlFor={id} className="text-sm font-semibold">
        {label}
      </Label>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      <input
        id={id}
        ref={ref}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onChange(file);
          e.target.value = "";
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => ref.current?.click()}>
          <Upload /> {saved || picked ? "Trocar arquivo" : "Escolher arquivo"}
        </Button>
        {(saved || picked) && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(hasExisting ? "remove" : "keep")}>
            <X /> Remover
          </Button>
        )}
      </div>
      <p className="mt-2 flex min-w-0 items-center gap-1.5 text-xs">
        {picked ? (
          <>
            <CheckCircle2 className="size-4 shrink-0 text-tone-emerald" />
            <span className="whitespace-normal [overflow-wrap:anywhere]">{picked.name}</span>
          </>
        ) : saved ? (
          <>
            <CheckCircle2 className="size-4 shrink-0 text-tone-emerald" />
            <span>Arquivo salvo</span>
          </>
        ) : (
          <span className="text-muted-foreground">Nenhum arquivo</span>
        )}
      </p>
    </div>
  );
}

function SongForm({ draft, received, song, defaults, onSaved, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const player = usePlayer();
  const lyricsRef = useRef<HTMLTextAreaElement>(null);
  const [title, setTitle] = useState(song?.title ?? received?.title ?? draft?.title ?? "");
  const [artist, setArtist] = useState(song?.artist ?? draft?.artist ?? "");
  const [lyrics, setLyrics] = useState(song?.lyrics ?? draft?.lyrics ?? "");
  const [notes, setNotes] = useState(song?.notes ?? "");
  const [category, setCategory] = useState(song?.category ?? draft?.category ?? defaults?.category ?? "");
  const [meetings, setMeetings] = useState<string[]>(song?.meetings ?? (draft?.meeting ? [draft.meeting] : defaults?.meetings ?? []));
  const [audio, setAudio] = useState<FileChoice>(received?.variant === "voz" ? received.file : draft?.audio ?? "keep");
  const [backing, setBacking] = useState<FileChoice>(received?.variant === "fundo" ? received.file : draft?.backing ?? "keep");
  const [chorus, setChorus] = useState<FileChoice>(received?.variant === "refrao" ? received.file : draft?.chorus ?? "keep");

  const mutation = useMutation({
    mutationFn: saveSong,
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["songs"] });
      player.syncSong(saved);
      toast.success(song ? "Música atualizada." : "Música adicionada à biblioteca.");
      onSaved?.(saved);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar."),
  });

  const insertMarker = (marker: string) => {
    const el = lyricsRef.current;
    const tag = `[${marker}]`;
    if (!el) {
      setLyrics((l) => `${l}${l && !l.endsWith("\n") ? "\n" : ""}${tag}\n`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    setLyrics(`${lyrics.slice(0, start)}${tag}${lyrics.slice(end)}`);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  const toggleMeeting = (id: string, checked: boolean) =>
    setMeetings((list) => (checked ? [...new Set([...list, id])] : list.filter((m) => m !== id)));

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) {
          toast.error("Informe o nome da música.");
          return;
        }
        if (meetings.length === 0) {
          toast.error("Escolha ao menos uma reunião em que a música pode ser usada.");
          return;
        }
        if (received && ![audio, backing, chorus].includes(received.file)) {
          toast.error("O áudio recebido foi removido. Feche e abra a ficha novamente.");
          return;
        }
        mutation.mutate({ existing: song, title, artist, lyrics, meetings, category, notes, audio, backing, chorus });
      }}
    >
      <DialogHeader>
        <DialogTitle>{song ? "Editar música" : "Nova música"}</DialogTitle>
        <DialogDescription>
          {draft ? "Confira a reunião e os arquivos antes de salvar na biblioteca. Sem áudio, a música entra no roteiro, mas não toca. Os links ficam no catálogo." : "Música com voz, fundo e refrão ficam ligados à mesma música. Os arquivos são opcionais."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="song-title">Nome da música</Label>
          <Input id="song-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Deus Soberano" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="song-artist">Cantor ou intérprete</Label>
          <Input id="song-artist" value={artist} onChange={(e) => setArtist(e.target.value)} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FileField
          label="Música com voz"
          hint={`MP3, WAV, M4A e outros, até ${MAX_AUDIO_MB} MB.`}
          hasExisting={!!song?.audio_path}
          choice={audio}
          onChange={setAudio}
        />
        <FileField
          label="Fundo instrumental"
          hint="A versão sem voz desta mesma música."
          hasExisting={!!song?.backing_path}
          choice={backing}
          onChange={setBacking}
        />
        <FileField
          label="Áudio do refrão"
          hint={`Envie só o refrão desta música, até ${MAX_AUDIO_MB} MB.`}
          hasExisting={!!song?.chorus_path}
          choice={chorus}
          onChange={setChorus}
        />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Reuniões em que pode ser usada</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MEETINGS.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-sm">
              <Checkbox checked={meetings.includes(m.id)} onCheckedChange={(v) => toggleMeeting(m.id, v === true)} />
              <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
                {m.name} <span className="text-muted-foreground">· {m.day}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor="song-category">Categoria musical</Label>
        <Select value={category || "none"} onValueChange={(v) => setCategory(v === "none" ? "" : v)}>
          <SelectTrigger id="song-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem categoria</SelectItem>
            {ALL_CATEGORIES.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="song-lyrics">Letra</Label>
        <div className="flex flex-wrap gap-1.5">
          {LYRIC_MARKERS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => insertMarker(m)}
              className="rounded-md border border-tone-amber/40 bg-tone-amber/10 px-2 py-1 text-xs font-semibold text-tone-amber hover:bg-tone-amber/20"
            >
              [{m}]
            </button>
          ))}
        </div>
        <Textarea
          id="song-lyrics"
          ref={lyricsRef}
          value={lyrics}
          onChange={(e) => setLyrics(e.target.value)}
          rows={9}
          placeholder={"[Refrão]\nEscreva a letra aqui…"}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="song-notes">Informações adicionais</Label>
        <Textarea id="song-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Tom, observações, quando usar…" />
      </div>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="animate-spin" />}
          {mutation.isPending ? "Salvando…" : "Salvar música"}
        </Button>
      </DialogFooter>
    </form>
  );
}
