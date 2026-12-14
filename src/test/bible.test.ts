import { describe, expect, it } from "vitest";
import { ALL_CHAPTERS, ANNUAL_PLAN, BIBLE_BOOKS, chapterKey, completedDays, dayComplete, isBibleChapter, parseBibleProgress, passageLabel, planDay, readKeys, validDate } from "@/lib/bible";
describe("leitura bíblica", () => {
  it("contém os 66 livros e todos os 1189 capítulos", () => {
    expect(BIBLE_BOOKS).toHaveLength(66); expect(ALL_CHAPTERS).toHaveLength(1189);
    expect(BIBLE_BOOKS.filter(b => b.testament === "Antigo Testamento")).toHaveLength(39);
  });
  it("divide a Bíblia inteira em 365 dias, sem omitir ou repetir capítulos", () => {
    expect(ANNUAL_PLAN).toHaveLength(365); expect(ANNUAL_PLAN.flat()).toEqual(ALL_CHAPTERS);
    expect(new Set(ANNUAL_PLAN.flat().map(chapterKey)).size).toBe(1189);
    expect(ANNUAL_PLAN.every(d => d.length === 3 || d.length === 4)).toBe(true);
    expect(passageLabel(ANNUAL_PLAN[0] ?? [])).toBe("Gênesis 1–3");
    expect(passageLabel(ANNUAL_PLAN[364] ?? [])).toBe("Apocalipse 19–22");
  });
  it("o checklist e o plano compartilham o progresso, incluindo desmarcação", () => {
    const day = ANNUAL_PLAN[0] ?? []; const read = readKeys(day);
    expect(dayComplete(day, read)).toBe(true); expect(completedDays(read)).toBe(1);
    read.delete("1:2"); expect(dayComplete(day, read)).toBe(false); expect(completedDays(read)).toBe(0);
    expect(completedDays(readKeys(ALL_CHAPTERS))).toBe(365);
  });
  it("a data escolhida começa no dia 1 e respeita o calendário inclusive ano bissexto", () => {
    expect(planDay("2026-12-14", "2026-12-14")).toBe(1);
    expect(planDay("2024-02-28", "2024-03-01")).toBe(3);
    expect(planDay("2026-12-14", "2026-12-13")).toBe(1);
    expect(planDay("2025-01-01", "2026-12-14")).toBe(365);
    expect(validDate("2026-02-30")).toBe(false);
  });
  it("valida capítulos e progresso restaurado sem importar ids de outra conta", () => {
    expect(isBibleChapter({ book_id: 66, chapter: 23 })).toBe(false);
    expect(isBibleChapter({ book_id: 19, chapter: 150 })).toBe(true);
    expect(parseBibleProgress({ startDate: null, chapters: [{ book_id: 1, chapter: 1, user_id: "outro" }, { book_id: 1, chapter: 1 }] })).toEqual({ startDate: null, chapters: [{ book_id: 1, chapter: 1 }] });
    expect(() => parseBibleProgress({ startDate: "2026-02-30", chapters: [] })).toThrow();
    expect(() => parseBibleProgress({ startDate: null, chapters: [{ book_id: 67, chapter: 1 }] })).toThrow();
  });
});
