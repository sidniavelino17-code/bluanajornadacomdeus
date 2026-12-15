import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { keys, saveSermon, type Sermon } from "@/lib/library";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sermon: Sermon | null;
}

export function SermonFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {props.open && <SermonForm key={props.sermon?.id ?? "new"} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function SermonForm({ sermon, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(sermon?.title ?? "");
  const [theme, setTheme] = useState(sermon?.theme ?? "");
  const [scripture, setScripture] = useState(sermon?.scripture ?? "");
  const [content, setContent] = useState(sermon?.content ?? "");
  const mutation = useMutation({
    mutationFn: saveSermon,
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.sermons }),
        queryClient.invalidateQueries({ queryKey: keys.sermon(saved.id) }),
      ]);
      toast.success(sermon ? "Mensagem atualizada." : "Mensagem criada.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a mensagem."),
  });

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim()) {
          toast.error("Dê um título para a mensagem.");
          return;
        }
        mutation.mutate({ existing: sermon, title, theme, scripture, content });
      }}
    >
      <DialogHeader>
        <DialogTitle>{sermon ? "Editar mensagem" : "Nova mensagem"}</DialogTitle>
        <DialogDescription>
          Organize a Palavra do seu jeito. O tema e a passagem bíblica são opcionais.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="sermon-title">Título da mensagem</Label>
          <Input
            id="sermon-title"
            className="min-h-11"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Uma fé que permanece"
            autoFocus
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="sermon-theme">Tema ou categoria</Label>
          <Input
            id="sermon-theme"
            className="min-h-11"
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
            placeholder="Ex.: Fé, Família, Domingo, FJU"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="sermon-scripture">Passagem bíblica</Label>
          <Input
            id="sermon-scripture"
            className="min-h-11"
            value={scripture}
            onChange={(event) => setScripture(event.target.value)}
            placeholder="Ex.: Romanos 12:1-2"
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="sermon-content">Esboço da mensagem</Label>
        <Textarea
          id="sermon-content"
          className="min-h-72 resize-y leading-relaxed"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={
            "Escreva sua introdução, tópicos, versículos e conclusão.\n\nUse linhas separadas para deixar a leitura confortável no púlpito."
          }
        />
      </div>

      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => onOpenChange(false)}
        >
          Cancelar
        </Button>
        <Button type="submit" className="min-h-11" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="animate-spin" />}
          {sermon ? "Salvar alterações" : "Criar mensagem"}
        </Button>
      </DialogFooter>
    </form>
  );
}
