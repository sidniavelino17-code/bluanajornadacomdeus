import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Clock3, Lightbulb, ListChecks, Loader2, MessageCircleQuestion, Mic, PartyPopper, Sparkles } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { prepareMeetingWithAi } from "@/lib/meeting-assistant.functions";

export const Route = createFileRoute("/_authenticated/assistente")({
  head: () => pageHead("Assistente de reuniões", "Prepare roteiros, reflexões e momentos da sua reunião com a Bluana IA."),
  component: MeetingAssistantPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const tasks = [
  { id: "roteiro", label: "Montar roteiro", description: "Organize a reunião do início ao fim.", icon: ListChecks },
  { id: "reflexao", label: "Preparar reflexão", description: "Estruture uma reflexão bíblica.", icon: BookOpen },
  { id: "perguntas", label: "Criar perguntas", description: "Estimule a participação do grupo.", icon: MessageCircleQuestion },
  { id: "abertura", label: "Preparar abertura", description: "Comece a reunião com clareza e acolhimento.", icon: Mic },
  { id: "encerramento", label: "Preparar encerramento", description: "Conclua com uma mensagem objetiva.", icon: Lightbulb },
  { id: "tempo", label: "Distribuir o tempo", description: "Planeje a duração de cada momento.", icon: Clock3 },
  { id: "brincadeira", label: "Criar brincadeira", description: "Dinâmica divertida, inclusiva e com propósito.", icon: PartyPopper },
] as const;

type TaskId = (typeof tasks)[number]["id"];

function MeetingAssistantPage() {
  const prepare = useServerFn(prepareMeetingWithAi);
  const [task, setTask] = useState<TaskId>("roteiro");
  const [theme, setTheme] = useState("");
  const [audience, setAudience] = useState("");
  const [duration, setDuration] = useState("60");
  const [notes, setNotes] = useState("");
  const [groupSize, setGroupSize] = useState("");
  const [setting, setSetting] = useState("");
  const [materials, setMaterials] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => prepare({ data: { task, theme: theme.trim(), audience: audience.trim(), duration: Number(duration), notes: notes.trim(), groupSize: groupSize.trim(), setting: setting.trim(), materials: materials.trim() } }),
    onMutate: () => { setAnswer(""); setError(""); },
    onSuccess: (result) => {
      if (result.error) setError(result.error);
      else setAnswer(result.answer);
    },
    onError: () => setError("Não foi possível conectar à assistente. Tente novamente."),
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="relative isolate overflow-hidden rounded-[1.7rem] border border-primary/35 bg-gradient-to-br from-[#071b45] via-[#07132f] to-[#030817] p-5 shadow-[0_18px_60px_-28px_rgba(0,120,255,.45)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="flex items-center gap-3">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 text-cyan-200">
            <Sparkles className="size-6" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-300">Bluana IA</p>
            <h1 className="text-2xl font-black text-white sm:text-3xl">Assistente de reuniões</h1>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-blue-100/85 sm:text-base">
          Prepare reuniões, reflexões e dinâmicas de integração com ideias organizadas e orientações práticas. Revise e adapte o material antes de utilizá-lo.
        </p>
      </section>

      <section className="space-y-3" aria-labelledby="task-heading">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">O que vamos preparar?</p>
          <h2 id="task-heading" className="mt-1 text-xl font-bold">Escolha uma ajuda</h2>
        </div>
        <div className="blu-tiles grid gap-2 sm:grid-cols-2">
          {tasks.map((item) => {
            const Icon = item.icon;
            const selected = task === item.id;
            return (
              <button key={item.id} type="button" aria-pressed={selected} onClick={() => setTask(item.id)}
                className={`flex min-h-20 items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${selected ? "border-primary bg-primary/10 shadow-[0_0_22px_-12px_rgba(0,130,255,.8)]" : "border-border bg-card hover:border-primary/45"}`}>
                <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${selected ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{item.label}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{item.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); if (theme.trim().length >= 2 && !mutation.isPending) mutation.mutate(); }}>
          <div className="grid gap-1.5">
            <Label htmlFor="meeting-theme">Tema ou objetivo da reunião</Label>
            <Textarea id="meeting-theme" value={theme} maxLength={240} rows={3} onChange={(event) => setTheme(event.target.value)}
              placeholder="Ex.: fortalecer a fé, perseverança na oração ou família..." />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="meeting-audience">Público (opcional)</Label>
              <Input id="meeting-audience" value={audience} maxLength={120} onChange={(event) => setAudience(event.target.value)}
                placeholder="Ex.: jovens, famílias, equipe..." />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="meeting-duration">Tempo disponível (minutos)</Label>
              <Input id="meeting-duration" type="number" min={5} max={240} value={duration} onChange={(event) => setDuration(event.target.value)} />
            </div>
          </div>
          {task === "brincadeira" && (
            <div className="grid gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="game-group-size">Quantidade de participantes (opcional)</Label>
                <Input id="game-group-size" value={groupSize} maxLength={80} onChange={(event) => setGroupSize(event.target.value)} placeholder="Ex.: 12 a 20 pessoas" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="game-setting">Espaço disponível (opcional)</Label>
                <Input id="game-setting" value={setting} maxLength={160} onChange={(event) => setSetting(event.target.value)} placeholder="Ex.: salão, sala pequena, área aberta" />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="game-materials">Materiais disponíveis (opcional)</Label>
                <Input id="game-materials" value={materials} maxLength={240} onChange={(event) => setMaterials(event.target.value)} placeholder="Ex.: papel, canetas, copos; ou nenhum material" />
              </div>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="meeting-notes">Orientações adicionais (opcional)</Label>
            <Textarea id="meeting-notes" value={notes} maxLength={500} rows={2} onChange={(event) => setNotes(event.target.value)}
              placeholder="Algum versículo, foco ou detalhe que devemos considerar?" />
          </div>
          <Button type="submit" className="min-h-12 w-full" disabled={theme.trim().length < 2 || Number(duration) < 5 || Number(duration) > 240 || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {mutation.isPending ? "Preparando sua reunião..." : "Preparar com a Bluana IA"}
          </Button>
        </form>
      </section>

      {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">{error}</p>}

      {answer && (
        <section aria-label="Resultado da assistente" className="rounded-2xl border border-primary/30 bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
            <Sparkles className="size-5 text-primary" />
            <h2 className="font-bold">Sua preparação</h2>
          </div>
          <div className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">{answer}</div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => { void navigator.clipboard?.writeText(answer); }}>Copiar conteúdo</Button>
            <Button type="button" variant="ghost" onClick={() => { setAnswer(""); setError(""); }}>Nova preparação</Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Confira referências bíblicas e adapte o conteúdo à orientação da sua reunião.</p>
        </section>
      )}

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        As informações digitadas são enviadas ao serviço de IA para gerar a resposta. A preparação não é salva no banco de dados do Bluana.
      </p>
    </div>
  );
}
