import { z } from "zod";
import { fresh, keyText, type Item } from "@/lib/studio";

export const assistants = [
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Gemini", url: "https://gemini.google.com/app" },
  { name: "Claude", url: "https://claude.ai/new" },
];

const line = z.string().trim().min(1).max(1000);
const game = z.object({
  titulo: line.max(160),
  participantes: line,
  duracao: line,
  materiais: line,
  objetivo: line,
  passos: z.array(line).min(1).max(20),
  dica: line,
  reserva: z.array(z.object({
    texto: line, resposta: z.string().trim().max(1000).optional(),
  })).min(1).max(50),
});
export type Game = z.infer<typeof game>;
export const limit = 120000;

export function command(request: string) {
  return [
    "Crie de 1 a 5 brincadeiras originais para jovens em português do Brasil. Se não houver quantidade, crie uma.",
    "Pedido do dirigente: " + request.trim(),
    "Proponha atividades seguras e inclusivas, sem constrangimento ou dados pessoais.",
    "Inclua instruções completas e material reserva pronto para usar. Separe cada gabarito da pista.",
    "Responda só com uma lista JSON neste formato, substituindo os exemplos pelos dados reais.",
    '[{"titulo":"Nome","participantes":"Quantidade","duracao":"Tempo","materiais":"Lista ou nenhum","objetivo":"Objetivo","passos":["Primeiro passo","Próximo passo"],"dica":"Dica ao dirigente","reserva":[{"texto":"Pista, pergunta ou desafio","resposta":"Gabarito ou string vazia"}]}]',
  ].join("\n");
}

export function parseGames(raw: string): Game[] {
  if (raw.length > limit) throw new Error("Resposta grande demais. Peça um lote menor.");
  let value: unknown;
  try {
    value = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, ""));
  } catch {
    throw new Error("Cole só o JSON completo. Se veio em texto, peça à IA o formato indicado no comando.");
  }
  const parsed = z.array(game).min(1).max(5).safeParse(Array.isArray(value) ? value : [value]);
  if (!parsed.success) throw new Error("Confira o formato do comando. Envie de 1 a 5 fichas completas com passos e reserva.");
  return parsed.data;
}

export function uniqueGames(batch: Game[], titles: string[]) {
  const seen = new Set(titles.map(keyText));
  return batch.filter(g => {
    const key = keyText(g.titulo);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function gameItems(g: Game): Item[] {
  const entry = fresh();
  const pack = "ia:" + entry.id;
  const folder = "Criações com IA";
  return [
    { ...entry, pack, folder, title: g.titulo, people: g.participantes,
      time: g.duracao, materials: g.materiais, goal: g.objetivo,
      body: g.passos.join("\n"), tip: g.dica },
    ...g.reserva.map((r, i) => ({
      ...fresh("Material"), pack, folder, title: g.titulo + " · Reserva " + (i + 1),
      body: r.texto, answer: r.resposta ?? "",
    })),
  ];
}
