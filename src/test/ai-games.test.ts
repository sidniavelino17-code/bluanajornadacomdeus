import { expect, it } from "vitest";
import { assistants, command, gameItems, parseGames, uniqueGames } from "@/lib/ai-games";
import { card } from "@/lib/studio";

const demo = { titulo: "Ação", participantes: "20 jovens", duracao: "5 min", materiais: "Nenhum",
  objetivo: "Integrar", passos: ["Forme duplas", "Leia a pista"], dica: "Reveze",
  reserva: [{ texto: "Quem construiu a arca?", resposta: "Noé" }] };

it("oferece três destinos sem incluir dados do pedido na URL", () => {
  expect(assistants.map(a => new URL(a.url).hostname)).toEqual(["chatgpt.com", "gemini.google.com", "claude.ai"]);
  for (const a of assistants) expect(new URL(a.url).search).toBe("");
  expect(command("grupo pequeno")).toContain("grupo pequeno");
});

it("importa respostas com e sem bloco Markdown e separa os gabaritos", () => {
  const raw = JSON.stringify([{ ...demo, id: "base:1", media: ["externo"] }]);
  const games = parseGames("```json\n" + raw + "\n```");
  expect(games).toEqual(parseGames(JSON.stringify(demo)));
  const items = games.flatMap(gameItems).map(x => card.parse(x));
  expect(items[0]!.body).toBe(demo.passos.join("\n"));
  expect(items[0]!.media).toEqual([]);
  expect(items[0]!.id).not.toBe("base:1");
  expect(items[1]).toMatchObject({ pack: items[0]!.pack, type: "Material", body: demo.reserva[0]!.texto, answer: "Noé" });
});

it("ignora títulos repetidos no catálogo e no lote", () => {
  expect(uniqueGames([demo, demo], [])).toEqual([demo]);
  expect(uniqueGames([demo], [" ACAO "])).toEqual([]);
});

it("recusa lotes inválidos sem importar fichas parciais", () => {
  for (const raw of ["incompleto", "[]", JSON.stringify([demo, {}]), JSON.stringify(Array(6).fill(demo)),
    JSON.stringify({ ...demo, reserva: [] }), JSON.stringify({ ...demo, passos: [" "] })]) {
    expect(() => parseGames(raw)).toThrow();
  }
});
