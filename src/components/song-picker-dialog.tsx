import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Plus, Search } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { songsQuery, type Song } from "@/lib/library";
import { songsForMeeting, type Meeting } from "@/lib/meetings";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting: Meeting;
  title: string;
  addedIds: string[];
  stages?: ReadonlySet<string>;
  onPick: (song: Song) => void;
  onCreateNew: () => void;
}

export function SongPickerDialog({ open, onOpenChange, meeting, title, addedIds, stages, onPick, onCreateNew }: Props) {
  const { data: songs } = useSuspenseQuery(songsQuery);
  const [q, setQ] = useState("");
  const normalize = (value:string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const term = normalize(q.trim());
  const list = songsForMeeting(songs, meeting.id).filter(
    (s) => (!stages || stages.has(s.category)) && (!term || normalize(s.title).includes(term) || normalize(s.artist).includes(term)),
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{stages ? "Aparecem músicas das etapas do roteiro. Confira a categoria na Biblioteca se uma faixa estiver faltando." : "Músicas liberadas para "+meeting.name+"."}</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar música"
            placeholder="Buscar por música ou cantor"
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <ul className="grid gap-1">
          {list.map((song) => {
            const added = addedIds.includes(song.id);
            return (
              <li key={song.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent/50">
                <div className="min-w-0">
                  <p className="whitespace-normal [overflow-wrap:anywhere] font-medium">{song.title}</p>
                  <p className="whitespace-normal [overflow-wrap:anywhere] text-xs text-muted-foreground">{song.artist || "—"}</p>
                </div>
                <Button
                  size="sm"
                  variant={added ? "ghost" : "secondary"}
                  disabled={added}
                  onClick={() => onPick(song)}
                  aria-label={added ? `${song.title} já adicionada` : `Adicionar ${song.title}`}
                >
                  {added ? <Check /> : <Plus />}
                  {added ? "Adicionada" : "Adicionar"}
                </Button>
              </li>
            );
          })}
        </ul>
        {list.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhuma música liberada para esta reunião{term ? " com essa busca" : ""}.
          </p>
        )}
        <Button variant="outline" onClick={onCreateNew}>
          <Plus /> Cadastrar nova música
        </Button>
      </DialogContent>
    </Dialog>
  );
}
