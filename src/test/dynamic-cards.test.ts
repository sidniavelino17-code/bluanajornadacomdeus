import { describe, expect, it } from "vitest";
import { build, groups, sizes } from "@/lib/dynamic-cards";

describe("Acervo de dinâmicas", () => {
  it("confere contagens, enunciados, níveis e respostas", () => {
    const seen = new Set<string>();
    groups.forEach((name, index) => {
      const cards = build(index);
      expect(cards.length, name).toBe(sizes[index]);
      expect(cards.length).toBeGreaterThanOrEqual(200);
      for (const card of cards) {
        const key = card.q.normalize("NFD").toLowerCase().replace(/[^a-z0-9+×−]/g, "");
        if (!key || seen.has(key)) throw new Error("Repetição: " + card.q);
        seen.add(key);
        if (![1, 2, 3].includes(card.level)) throw new Error(card.q);
        if (card.options.length && (!card.options.includes(card.a) ||
          new Set(card.options).size !== card.options.length)) throw new Error(card.q);
      }
    });
    expect(seen.size).toBeGreaterThan(50000);
  });
});

describe("Pegadinhas bíblicas", () => {
  it("mantém as piadas curtas e não repete duplas invertidas", () => {
    const deck = build(23);
    expect(deck.filter(c => !c.generated)).toHaveLength(300);
    const pairs = new Set<string>();
    for (const c of deck) {
      if (!c.a || !c.note || !c.ref || !c.kind) throw new Error(c.q);
      if (!c.generated || c.scenes?.length===3) continue;
      if (c.scenes?.length !== 2 || c.scenes[0] === c.scenes[1]) throw new Error(c.q);
      const key = [...c.scenes].sort().join("|");
      if (pairs.has(key)) throw new Error(key);
      pairs.add(key);
    }
    const triples = deck.filter(c=>c.scenes?.length===3);
    expect(new Set(triples.map(c=>c.scenes?.slice().sort().join("|"))).size).toBe(40200);
    for (const mode of [6,7,8,9]) expect(deck.filter(c=>c.mode===mode)).toHaveLength(10100);
    expect(pairs.size).toBe(4950);
  });
});
