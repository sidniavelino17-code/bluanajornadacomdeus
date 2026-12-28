import { useRef, useState } from "react";
import { ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/components/studio-store";
import { assistants, command, gameItems, limit, parseGames, uniqueGames, type Game } from "@/lib/ai-games";

type Props = { titles: string[]; showGames: () => void };

export function AiGames({ titles, showGames }: Props) {
  const { save, ready, status } = useStudio();
  const [request, setRequest] = useState("Crie uma dinâmica de integração para 20 jovens em 10 minutos, sem materiais.");
  const [raw, setRaw] = useState("");
  const [batch, setBatch] = useState<Game[]>([]);
  const [notice, notify] = useState("");
  const [feedback, report] = useState("");
  const [added, setAdded] = useState(false);
  const prompt = useRef<HTMLTextAreaElement>(null);
  const unique = uniqueGames(batch, titles);
  const text = command(request);
  const field = "w-full rounded-xl border border-blue-400/40 bg-blue-950 p-3 text-base text-white";

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      notify("Comando copiado. Escolha a IA e cole na conversa.");
    } catch {
      prompt.current?.focus();
      prompt.current?.select();
      notify("Use Copiar no texto selecionado e escolha a IA.");
    }
  }

  function preview() {
    try {
      setBatch(parseGames(raw));
      report("Confira as regras, a segurança e as respostas antes de salvar.");
    } catch (err) {
      setBatch([]);
      report(err instanceof Error ? err.message : "Confira a resposta.");
    }
  }

  function add() {
    if (!ready || !unique.length) return;
    const items = unique.flatMap(gameItems);
    save(a => ({ ...a, items: [...items, ...a.items] }));
    setAdded(true);
    setBatch([]);
    report("Adicionado ao Estúdio neste navegador. Confira o estado do salvamento abaixo.");
  }

  return (
    <details className="rounded-2xl border border-blue-500/60 bg-[#041440] p-4 text-white">
      <summary className="cursor-pointer font-bold">
        <Sparkles className="mr-2 inline size-5 text-cyan-300" />Conversar com IA
      </summary>
      <div className="mt-4 space-y-3 text-sm [overflow-wrap:anywhere]">
        <label className="block font-semibold">1. Descreva até 5 brincadeiras
          <textarea className={field} rows={3} maxLength={1500} value={request}
            onChange={e => { setRequest(e.target.value); notify(""); }} />
        </label>
        <p>Evite dados pessoais. Só você envia o pedido ao colar na conversa e confirmar.</p>
        <textarea aria-label="Comando completo" className={field} ref={prompt} readOnly rows={3} value={text} />
        <Button className="w-full" disabled={!request.trim()} onClick={copy}>Copiar comando</Button>
        <p role="status" className="text-cyan-200">{notice}</p>
        <p className="font-semibold">2. Abra uma IA em outra aba</p>
        <div className="flex flex-wrap gap-2">
          {assistants.map(a => <a key={a.name} href={a.url} target="_blank" rel="noopener noreferrer"
            className="flex min-h-11 grow items-center justify-center gap-1 rounded-xl bg-blue-700 px-3 font-bold">
            {a.name}<ExternalLink className="size-4" />
          </a>)}
        </div>
        <label className="block font-semibold">3. Volte e cole a resposta completa
          <textarea className={field} rows={4} value={raw} placeholder="Cole aqui a lista JSON recebida"
            onChange={e => { setRaw(e.target.value); setBatch([]); report(""); setAdded(false); }} />
        </label>
        <Button disabled={!raw.trim()} onClick={preview}>Revisar resposta</Button>
        <p role="status" className="text-cyan-200">{raw.length > limit ? "Peça um lote menor." : feedback}</p>
        {batch.map((g, i) => <article key={i} className="space-y-2 rounded-xl bg-blue-950 p-3">
          <h3 className="text-base font-bold">{g.titulo}</h3>
          {!unique.includes(g) && <p className="text-amber-200">Título repetido. Será ignorado.</p>}
          <p>{g.participantes} · {g.duracao} · {g.materiais}</p>
          <p>{g.objetivo}</p>
          <ol className="list-decimal pl-5">{g.passos.map((s,j) => <li key={j}>{s}</li>)}</ol>
          <p>Dica para o dirigente — {g.dica}</p>
          <details><summary className="cursor-pointer">Material reserva ({g.reserva.length})</summary>
            {g.reserva.map((r,j) => <div key={j} className="my-2 border-t pt-2">{r.texto}
              {r.resposta && <details><summary className="cursor-pointer text-cyan-200">Ver resposta</summary>{r.resposta}</details>}
            </div>)}
          </details>
        </article>)}
        {!!batch.length && <Button disabled={!ready || !unique.length} onClick={add}>Salvar no Estúdio ({unique.length})</Button>}
        {(added || !!batch.length) && <p role="status">{status}</p>}
        {added && <Button onClick={showGames}>Ver brincadeiras do Estúdio</Button>}
      </div>
    </details>
  );
}
