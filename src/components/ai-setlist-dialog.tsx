import { waitForAssistant } from "@/lib/assistant-wait";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Song } from "@/lib/library";
import { categoriesFor, type Meeting } from "@/lib/meetings";
import { THEME_MAX, type Suggestion } from "@/lib/setlist-ai";
import { suggestSetlist } from "@/lib/setlist-ai.functions";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting: Meeting;
  songs: Map<string, Song>;
  hasSetlist: boolean;
  onApply: (songIds: string[], mode: "append" | "replace") => void;
}

/** Asks the AI for a running order from the theme of the day; nothing changes until the operator confirms. */
export function AiSetlistDialog({ open, onOpenChange, meeting, songs, hasSetlist, onApply }: Props) {
  const suggest = useServerFn(suggestSetlist);
  const [theme, setTheme] = useState("");
  const [purpose, setPurpose] = useState("");
  const [result, setResult] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    retry: false,
    mutationFn: () => waitForAssistant(suggest({ data: { meetingId: meeting.id, theme: theme.trim(), purpose: purpose.trim() } })),
    onMutate: () => {
      setError(null);
      setResult(null);
    },
    onSuccess: (res) => {
      const known = res.suggestions.filter((s) => songs.has(s.songId));
      if (res.error || known.length === 0) {
        setError(res.error ?? "A IA não encontrou músicas para esse tema.");
      } else {
        setResult(known);
      }
    },
    onError: () => setError("Não foi possível falar com a IA. Tente novamente."),
  });

  const apply = (mode: "append" | "replace") => {
    if (!result) return;
    onApply(
      result.map((s) => s.songId),
      mode,
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-gold" aria-hidden="true" /> Montar com IA
          </DialogTitle>
          <DialogDescription>
            Informe o tema e o objetivo da reunião. A IA organiza uma sequência usando somente as músicas cadastradas para {meeting.name}.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (theme.trim().length >= 2 && !mutation.isPending) mutation.mutate();
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="ai-theme">Tema ou versículo do dia</Label>
            <Textarea
              id="ai-theme"
              value={theme}
              maxLength={THEME_MAX}
              rows={3}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Ex.: Cura e milagres — Isaías 53:5"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ai-purpose">Objetivo ou mensagem principal (opcional)</Label>
            <Textarea
              id="ai-purpose"
              value={purpose}
              maxLength={240}
              rows={2}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Ex.: levar a equipe à reflexão, fortalecer a fé e preparar para a oração."
            />
          </div>
          <Button type="submit" className="min-h-11" disabled={theme.trim().length < 2 || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {mutation.isPending ? "Pensando na sequência…" : result ? "Sugerir de novo" : "Sugerir sequência"}
          </Button>
        </form>

        {error && (
          <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
            {error}
          </p>
        )}

        {result && (
          <div aria-label="Sugestão da IA" role="region" className="grid gap-3">
            {categoriesFor(meeting).map((category) => {
              const picks = result.filter((s) => s.categoryId === category.id);
              if (picks.length === 0) return null;
              return (
                <div key={category.id}>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{category.label}</h3>
                  <ul className="mt-1 grid gap-1">
                    {picks.map((pick) => (
                      <li key={pick.songId} className="rounded-lg bg-muted/50 px-3 py-2">
                        <p className="text-sm font-semibold">{songs.get(pick.songId)?.title}</p>
                        {pick.reason && <p className="text-xs text-muted-foreground">{pick.reason}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            <DialogFooter className="gap-2">
              {hasSetlist && (
                <Button variant="outline" onClick={() => apply("replace")}>
                  Substituir o roteiro
                </Button>
              )}
              <Button onClick={() => apply("append")}>{hasSetlist ? "Adicionar ao final" : "Usar esta sequência"}</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
