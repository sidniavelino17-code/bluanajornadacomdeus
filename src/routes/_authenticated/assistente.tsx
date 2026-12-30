import { waitForAssistant } from "@/lib/assistant-wait";
import {preparationKind,validDuration} from "@/lib/studio-policy";
import {useRef} from "react";
import {useQuery} from "@tanstack/react-query";
import {songsQuery} from "@/lib/library";
import {localPlan} from "@/lib/blue-local";
import {useStudio} from "@/components/studio-store";
import {fresh,put} from "@/lib/studio";
import {Designer} from "@/components/blue-designer";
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
  const studio=useStudio();
  const {data:songs}=useQuery({...songsQuery,retry:false});
  const {studioUserId}=Route.useRouteContext();
  const prefKey="bluana:assistant:"+studioUserId;
  const [prefs]=useState(()=>{try{return JSON.parse(localStorage.getItem(prefKey)||"{}")??{}}catch{return {}}});
  const [online,enable]=useState(false);
  const [savedType,rememberType]=useState<ReturnType<typeof preparationKind>>("Roteiro");
  const [origin,source]=useState("");
  const [title,name]=useState("");
  const [info,notice]=useState("");
  const [art,openArt]=useState(0);
  const local=useRef("");
  const [task, setTask] = useState<TaskId>("roteiro");
  const [theme, setTheme] = useState("");
  const [audience, setAudience] = useState<string>(typeof prefs.audience==="string"?prefs.audience:"");
  const [duration, setDuration] = useState<string>(typeof prefs.duration==="string"?prefs.duration:"60");
  const [notes, setNotes] = useState("");
  const [groupSize, setGroupSize] = useState("");
  const [setting, setSetting] = useState("");
  const [materials, setMaterials] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  function fallback(){
    source("Modelo local");setAnswer(local.current);
    setError("A IA externa não respondeu. Usamos o modelo local sem repetir a consulta.");
  }
  function run(){
    if(mutation.isPending||theme.trim().length<2)return;
    if(/^(?:crie|criar|faça|fazer|monte|montar)?\s*(?:um |uma )?(?:convite|banner|cartaz|arte)\b/i.test(theme.trim())){openArt(v=>v+1);return}
    if(!validDuration(Number(duration))){setError("Escolha um tempo inteiro entre 5 e 240 minutos.");return}
    setError("");notice("");rememberType(preparationKind(task));name(theme.trim().slice(0,200));
    local.current=localPlan({task,theme,audience,duration:Number(duration),notes,groupSize,setting,materials},studio.all,(songs??[]).map(s=>s.title));
    if(online&&!navigator.onLine){enable(false);fallback();return}
    if(online&&confirm("Enviar os campos preenchidos à IA do Lovable? Esta consulta pode consumir créditos. Cancelar usa o modelo local.")){
      enable(false);mutation.mutate();
    }else{enable(false);source("Modelo local");setAnswer(local.current)}
  }
  function voice(){
    type Recognition={lang:string;start:()=>void;onerror:()=>void;onresult:(e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void};
    const w=window as unknown as {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
    const Voice=w.SpeechRecognition??w.webkitSpeechRecognition;
    if(!Voice){notice("Ditado indisponível. Use o microfone do teclado.");return}
    if(!confirm("O navegador pode enviar sua fala ao serviço de reconhecimento de voz. Continuar?"))return;
    try{
      const mic=new Voice();mic.lang="pt-BR";
      mic.onerror=()=>notice("Não foi possível ouvir. Verifique a permissão do microfone.");
      mic.onresult=e=>{
        const s=e.results[0]?.[0]?.transcript?.slice(0,240)??"";
        const command=s.match(/^(roteiro|perguntas|reflexão|brincadeira|abertura|encerramento)\s+(?:sobre |de )?(.+)/i);
        if(command){setTask(command[1]!.toLowerCase().replace("reflexão","reflexao") as TaskId);setTheme(command[2]!)}else setTheme(s);
        notice("Revise o texto antes de continuar.");
      };mic.start();notice("Ouvindo…");
    }catch{notice("Microfone indisponível.")}
  }
  const mutation = useMutation({
    retry:false,
    networkMode:"always",
    retry: false,
    mutationFn: () => waitForAssistant(prepare({ data: { task, theme: theme.trim(), audience: audience.trim(), duration: Number(duration), notes: notes.trim(), groupSize: groupSize.trim(), setting: setting.trim(), materials: materials.trim() } })),
    onMutate: () => { setAnswer(""); setError(""); },
    onSuccess: (result) => {
      if (result.error||!result.answer) fallback();
      else {source("IA externa");setAnswer(result.answer)}
    },
    onError: fallback,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="relative isolate overflow-hidden rounded-[1.7rem] border border-primary/35 bg-gradient-to-br from-[#071b45] via-[#07132f] to-[#030817] p-5 shadow-[0_18px_60px_-28px_rgba(0,120,255,.45)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="flex min-w-0 flex-wrap items-center gap-3">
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
        <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); run(); }}>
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
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={voice}><Mic/>Ditar tema</Button>
            <Button type="button" variant="outline" onClick={()=>{try{localStorage.setItem(prefKey,JSON.stringify({audience,duration}));notice("Público e duração salvos neste aparelho.")}catch{notice("Não foi possível salvar.")}}}>Lembrar preferências</Button>
            <Designer key={art} initial={art>0} theme={theme} label="Criar convite"/>
          </div>
          <p className="text-xs text-muted-foreground">Experimente “Convite para jovens, sábado às 18h, tema Vencendo o Medo”. Para buscar materiais e músicas, use o tema como palavra-chave.</p>
          <p role="status">{info}</p>
          <label className="flex items-center gap-2 rounded-xl border p-3 text-sm">
            <input type="checkbox" checked={online} onChange={e=>enable(e.target.checked)}/>
            Usar IA externa só desta vez · pode consumir créditos
          </label>
          <Button type="submit" className="min-h-12 w-full" disabled={theme.trim().length < 2 || Number(duration) < 5 || Number(duration) > 240 || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {mutation.isPending ? "Preparando sua reunião..." : online?"Confirmar consulta externa":"Preparar no aparelho"}
          </Button>
        </form>
      </section>

      {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">{error}</p>}

      {answer && (
        <section aria-label="Resultado da assistente" className="rounded-2xl border border-primary/30 bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
            <Sparkles className="size-5 text-primary" />
            <h2 className="font-bold">Sua preparação · {origin}</h2>
          </div>
          <div className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">{answer}</div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button type="button" disabled={!studio.ready} onClick={()=>{
              const x={...fresh(savedType),title,body:answer,folder:"Assistente"};
              studio.save(v=>put(v,x));notice("Preparação adicionada ao Estúdio.");
            }}>Salvar no Estúdio</Button>
            <Designer theme={title} label="Abrir no Designer"/>
            <small role="status">{studio.status}</small>
            <Button type="button" variant="outline" onClick={() => { void navigator.clipboard?.writeText(answer); }}>Copiar conteúdo</Button>
            <Button type="button" variant="ghost" onClick={() => { setAnswer(""); setError(""); }}>Nova preparação</Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Confira referências bíblicas e adapte o conteúdo à orientação da sua reunião.</p>
        </section>
      )}

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        O modelo local usa regras e o acervo disponível. Somente a opção externa envia os campos do formulário à IA do Lovable.
      </p>
    </div>
  );
}
