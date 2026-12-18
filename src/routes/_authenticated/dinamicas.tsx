import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft, BookOpen, Brain, CalendarDays, Flame, Heart, Loader2,
  MessageCircleQuestion, PartyPopper, Sparkles, Smile, Trophy, Users,
  UsersRound, Lightbulb, CalendarClock,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { prepareMeetingWithAi } from "@/lib/meeting-assistant.functions";

export const Route = createFileRoute("/_authenticated/dinamicas")({
  head: () => pageHead("Dinâmicas e brincadeiras", "Crie quebra-gelos, jogos, dinâmicas bíblicas e atividades para grupos com a Bluana IA."),
  component: DynamicsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const categories = [
  { id: "Quebra-gelo", description: "Comece o encontro de um jeito leve.", icon: Smile },
  { id: "Integração", description: "Aproxime pessoas e fortaleça o grupo.", icon: Users },
  { id: "Descontração", description: "Momentos leves e divertidos.", icon: PartyPopper },
  { id: "Reflexão", description: "Atividades que levam a pensar.", icon: Brain },
  { id: "Jogos e desafios", description: "Raciocínio, cooperação e estratégia.", icon: Trophy },
  { id: "Comunhão", description: "Fortaleça amizade e cuidado mútuo.", icon: Heart },
  { id: "Fé e propósito", description: "Atividades ligadas à caminhada cristã.", icon: Sparkles },
  { id: "Com a Bíblia", description: "Aprendizado e conhecimento bíblico.", icon: BookOpen },
  { id: "Conversas e conexões", description: "Perguntas para boas conversas.", icon: MessageCircleQuestion },
  { id: "Momentos de avivamento", description: "Fé, oração e renovação espiritual.", icon: Flame },
  { id: "Pequenos grupos e células", description: "Ideias para grupos menores.", icon: UsersRound },
  { id: "Eventos especiais", description: "Encontros, celebrações e datas especiais.", icon: CalendarDays },
] as const;

type CategoryId = (typeof categories)[number]["id"];
type CollectionId = "retiro50" | "competicao" | "datas" | null;

const collections = [
  {
    id: "retiro50" as const,
    title: "50 dinâmicas para retiros e acampamentos",
    description: "Uma coleção de ideias curtas para escolher e adaptar.",
    icon: PartyPopper,
    category: "Eventos especiais" as CategoryId,
  },
  {
    id: "competicao" as const,
    title: "Competições bíblicas para jovens",
    description: "Desafios de conhecimento bíblico em equipe.",
    icon: Trophy,
    category: "Com a Bíblia" as CategoryId,
  },
  {
    id: "datas" as const,
    title: "Dinâmicas para datas especiais",
    description: "Atividades para celebrações e encontros temáticos.",
    icon: CalendarDays,
    category: "Eventos especiais" as CategoryId,
  },
];

function DynamicsPage() {
  const prepare = useServerFn(prepareMeetingWithAi);
  const [category, setCategory] = useState<CategoryId>("Quebra-gelo");
  const [collection, setCollection] = useState<CollectionId>(null);
  const [theme, setTheme] = useState("");
  const [audience, setAudience] = useState("Jovens e adultos");
  const [duration, setDuration] = useState("15");
  const [groupSize, setGroupSize] = useState("");
  const [setting, setSetting] = useState("");
  const [materials, setMaterials] = useState("");
  const [notes, setNotes] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [quickPhrase, setQuickPhrase] = useState("");
  const [quickAnswer, setQuickAnswer] = useState("");
  const [quickError, setQuickError] = useState("");
  const [dailyAnswer, setDailyAnswer] = useState("");
  const [dailyError, setDailyError] = useState("");

  const dailyDate = new Date().toLocaleDateString("en-CA");
  const dailyCacheKey = `bluana-dynamics-daily-${dailyDate}`;

  useEffect(() => {
    try {
      const cached = localStorage.getItem(dailyCacheKey);
      if (cached) setDailyAnswer(cached);
    } catch {
      // The daily idea still works when browser storage is unavailable.
    }
  }, [dailyCacheKey]);

  const quickMutation = useMutation({
    mutationFn: () => prepare({
      data: {
        task: "brincadeira",
        theme: quickPhrase.trim(),
        audience: audience.trim(),
        duration: Number(duration),
        notes: `MODO EXPRESSO: interprete a frase do usuário e resolva os detalhes que faltarem com escolhas simples e seguras. Não faça perguntas adicionais. Dê preferência a atividades fáceis de explicar, iniciar e concluir.\nPedido: ${quickPhrase.trim()}`,
        groupSize: groupSize.trim(),
        setting: setting.trim(),
        materials: materials.trim() || "Preferir nenhum material ou itens comuns e fáceis de encontrar",
      },
    }),
    onMutate: () => { setQuickAnswer(""); setQuickError(""); },
    onSuccess: (result) => { if (result.error) setQuickError(result.error); else setQuickAnswer(result.answer); },
    onError: () => setQuickError("Não foi possível conectar à Bluana IA. Tente novamente."),
  });

  const dailyMutation = useMutation({
    mutationFn: () => prepare({
      data: {
        task: "brincadeira",
        theme: `Sugestão de brincadeira do dia ${new Date().toLocaleDateString("pt-BR")}`,
        audience: "Jovens e adultos, adaptável para outras idades",
        duration: 10,
        notes: `Crie UMA sugestão diária especial, original e muito fácil de aplicar. Data local: ${dailyDate}. Varie o tipo de dinâmica conforme o dia; priorize integração, alegria, cooperação e, quando combinar, uma reflexão cristã breve. Deve funcionar com pouca preparação e ter alternativa sem materiais. Explique em linguagem direta, com fala inicial pronta para o líder, regras simples, etapas, tempo e encerramento. Não dependa de espaço amplo nem de compras. Participação voluntária e inclusiva.`,
        groupSize: "Adaptável a grupos pequenos ou grandes",
        setting: "Sala ou salão comum",
        materials: "Nenhum material; se necessário, oferecer alternativa sem materiais",
      },
    }),
    onMutate: () => { setDailyAnswer(""); setDailyError(""); },
    onSuccess: (result) => {
      if (result.error) setDailyError(result.error);
      else {
        setDailyAnswer(result.answer);
        try { localStorage.setItem(dailyCacheKey, result.answer); } catch { /* Cache is optional. */ }
      }
    },
    onError: () => setDailyError("Não foi possível preparar a sugestão de hoje. Tente novamente."),
  });

  const mutation = useMutation({
    mutationFn: () => {
      const collectionGuidance = collection === "retiro50"
        ? "Crie uma coleção com 50 dinâmicas para retiros e acampamentos. Apresente cada uma de forma resumida, numerada, com nome, objetivo e duração. Priorize variedade, inclusão e opções para espaços e materiais diferentes."
        : collection === "competicao"
          ? "Crie uma competição bíblica para jovens, com equipes, perguntas de conhecimento bíblico, regras claras, pontuação equilibrada e gabarito separado com referências para conferência."
          : collection === "datas"
            ? "Crie uma dinâmica temática para uma data especial. Se a data não foi informada, peça que a pessoa a especifique no campo de tema ou apresente sugestões de datas."
            : "";
      const fullNotes = [`Categoria escolhida: ${category}.`, collectionGuidance, notes.trim()].filter(Boolean).join("\n").slice(0, 500);
      return prepare({
        data: {
          task: "brincadeira",
          theme: theme.trim() || `Criar uma dinâmica de ${category.toLowerCase()}`,
          audience: audience.trim(),
          duration: Number(duration),
          notes: fullNotes,
          groupSize: groupSize.trim(),
          setting: setting.trim(),
          materials: materials.trim(),
        },
      });
    },
    onMutate: () => { setAnswer(""); setError(""); },
    onSuccess: (result) => {
      if (result.error) setError(result.error);
      else setAnswer(result.answer);
    },
    onError: () => setError("Não foi possível conectar à Bluana IA. Tente novamente."),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="relative isolate overflow-hidden rounded-[1.7rem] border border-primary/35 bg-gradient-to-br from-[#071b45] via-[#07132f] to-[#030817] p-5 shadow-[0_18px_60px_-28px_rgba(0,120,255,.45)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-blue-500/20 blur-3xl" />
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-100/80 transition-colors hover:text-white">
          <ArrowLeft className="size-4" /> Voltar ao início
        </Link>
        <div className="flex items-center gap-3">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 text-cyan-200">
            <PartyPopper className="size-6" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-300">Bluana IA</p>
            <h1 className="text-2xl font-black text-white sm:text-3xl">Dinâmicas e Brincadeiras</h1>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-blue-100/85 sm:text-base">
          Escolha uma categoria e crie atividades prontas para conduzir, com objetivo, participantes, duração, materiais, passo a passo e dica para o líder.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2" aria-label="Formas rápidas de encontrar brincadeiras">
        <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/10 to-blue-500/5 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2"><span className="inline-flex size-9 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><Lightbulb className="size-5" /></span><div><p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Mais fácil e rápido</p><h2 className="font-bold">Criar com uma frase</h2></div></div>
          <p className="mb-3 text-sm text-muted-foreground">Escreva do seu jeito. A Bluana entende o pedido e completa os detalhes que faltarem.</p>
          <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (quickPhrase.trim().length >= 3 && !quickMutation.isPending) quickMutation.mutate(); }}>
            <Textarea value={quickPhrase} onChange={(event) => setQuickPhrase(event.target.value)} maxLength={240} rows={2} placeholder="Ex.: quero uma brincadeira divertida para 15 jovens, sem usar materiais..." aria-label="Descreva a brincadeira em uma frase" />
            <Button type="submit" className="w-full" disabled={quickPhrase.trim().length < 3 || quickMutation.isPending}>{quickMutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />} {quickMutation.isPending ? "Preparando sua ideia..." : "Criar pela minha frase"}</Button>
          </form>
          {quickError && <p role="alert" className="mt-3 text-sm text-destructive">{quickError}</p>}
          {quickAnswer && <div className="mt-4 rounded-xl border border-border bg-background/70 p-3"><div className="mb-2 flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-primary" /> Sua brincadeira</div><div className="whitespace-pre-wrap break-words text-sm leading-6">{quickAnswer}</div><Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { void navigator.clipboard?.writeText(quickAnswer); }}>Copiar</Button></div>}
        </div>

        <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2"><span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><CalendarClock className="size-5" /></span><div><p className="text-xs font-bold uppercase tracking-wider text-amber-300">Novidade diária</p><h2 className="font-bold">Brincadeira sugerida de hoje</h2></div></div>
          <p className="mb-3 text-sm text-muted-foreground">Uma ideia simples preparada pela IA para você usar no encontro de hoje.</p>
          <Button type="button" variant="outline" className="w-full" onClick={() => dailyMutation.mutate()} disabled={dailyMutation.isPending}>{dailyMutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />} {dailyMutation.isPending ? "Preparando sugestão..." : dailyAnswer ? "Gerar outra sugestão de hoje" : "Preparar sugestão de hoje"}</Button>
          {dailyError && <p role="alert" className="mt-3 text-sm text-destructive">{dailyError}</p>}
          {dailyAnswer && <div className="mt-4 rounded-xl border border-border bg-background/70 p-3"><div className="mb-2 flex items-center gap-2 font-semibold"><PartyPopper className="size-4 text-primary" /> Ideia do dia</div><div className="whitespace-pre-wrap break-words text-sm leading-6">{dailyAnswer}</div><Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { void navigator.clipboard?.writeText(dailyAnswer); }}>Copiar</Button><p className="mt-2 text-xs text-muted-foreground">A sugestão fica guardada neste aparelho durante o dia.</p></div>}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="categories-title">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Encontre uma ideia</p>
          <h2 id="categories-title" className="mt-1 text-xl font-bold">Escolha uma categoria</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((item) => {
            const Icon = item.icon;
            const selected = category === item.id && collection === null;
            return (
              <button key={item.id} type="button" aria-pressed={selected}
                onClick={() => { setCategory(item.id); setCollection(null); }}
                className={`flex min-h-20 items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${selected ? "border-primary bg-primary/10 shadow-[0_0_22px_-12px_rgba(0,130,255,.8)]" : "border-border bg-card hover:border-primary/45"}`}>
                <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${selected ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{item.id}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{item.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="collections-title">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Explore por ocasião</p>
          <h2 id="collections-title" className="mt-1 text-xl font-bold">Coleções especiais</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {collections.map((item) => {
            const Icon = item.icon;
            const selected = collection === item.id;
            return (
              <button key={item.id} type="button" aria-pressed={selected}
                onClick={() => { setCollection(item.id); setCategory(item.category); }}
                className={`rounded-2xl border p-4 text-left transition-colors ${selected ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/45"}`}>
                <span className="mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                <span className="block text-sm font-bold">{item.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.description}</span>
              </button>
            );
          })}
        </div>
        {collection === "retiro50" && <p className="text-xs text-muted-foreground">A Bluana IA vai gerar 50 sugestões resumidas para você escolher e adaptar; não é uma lista fixa armazenada no aplicativo.</p>}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6" aria-labelledby="create-title">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Personalize sua atividade</p>
          <h2 id="create-title" className="mt-1 text-xl font-bold">Criar com a Bluana IA</h2>
          <p className="mt-1 text-sm text-muted-foreground">Categoria selecionada: <span className="font-semibold text-foreground">{category}</span></p>
        </div>
        <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); if (!mutation.isPending) mutation.mutate(); }}>
          <div className="grid gap-1.5">
            <Label htmlFor="dynamics-theme">Tema ou objetivo (opcional)</Label>
            <Input id="dynamics-theme" value={theme} maxLength={240} onChange={(event) => setTheme(event.target.value)} placeholder="Ex.: união, confiança, fé, amizade..." />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="dynamics-audience">Público ou faixa etária</Label>
              <Input id="dynamics-audience" value={audience} maxLength={120} onChange={(event) => setAudience(event.target.value)} placeholder="Ex.: adolescentes, jovens, famílias..." />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dynamics-duration">Tempo disponível (minutos)</Label>
              <Input id="dynamics-duration" type="number" min={5} max={240} value={duration} onChange={(event) => setDuration(event.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dynamics-group">Quantidade de participantes (opcional)</Label>
              <Input id="dynamics-group" value={groupSize} maxLength={80} onChange={(event) => setGroupSize(event.target.value)} placeholder="Ex.: 10 a 20 pessoas" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dynamics-space">Espaço disponível (opcional)</Label>
              <Input id="dynamics-space" value={setting} maxLength={160} onChange={(event) => setSetting(event.target.value)} placeholder="Ex.: sala, salão, área aberta..." />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="dynamics-materials">Materiais disponíveis (opcional)</Label>
            <Input id="dynamics-materials" value={materials} maxLength={240} onChange={(event) => setMaterials(event.target.value)} placeholder="Ex.: papel, canetas ou nenhum material" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="dynamics-notes">Orientações adicionais (opcional)</Label>
            <Textarea id="dynamics-notes" value={notes} maxLength={500} rows={2} onChange={(event) => setNotes(event.target.value)} placeholder="Informe um versículo, uma data especial ou alguma preferência..." />
          </div>
          <Button type="submit" className="min-h-12 w-full" disabled={Number(duration) < 5 || Number(duration) > 240 || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {mutation.isPending ? "Criando sua dinâmica..." : "Criar com a Bluana IA"}
          </Button>
        </form>
      </section>

      {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">{error}</p>}

      {answer && (
        <section aria-label="Resultado da dinâmica" className="rounded-2xl border border-primary/30 bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
            <Sparkles className="size-5 text-primary" />
            <h2 className="font-bold">Sua dinâmica está pronta</h2>
          </div>
          <div className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">{answer}</div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => { void navigator.clipboard?.writeText(answer); }}>Copiar conteúdo</Button>
            <Button type="button" variant="ghost" onClick={() => { setAnswer(""); setError(""); }}>Criar outra dinâmica</Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Revise as instruções e adapte a atividade ao espaço e às pessoas presentes. A participação deve ser respeitosa e voluntária.</p>
        </section>
      )}

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        As informações digitadas são enviadas ao serviço de IA para gerar a resposta. O conteúdo não é salvo no banco de dados da Bluana.
      </p>
    </div>
  );
}
