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
