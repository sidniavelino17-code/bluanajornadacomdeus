import { describe, expect, it } from "vitest";

import {
  clampPulpitFontSize,
  cleanSermonDraft,
  formatPulpitDuration,
  parseSermons,
  type Sermon,
} from "@/lib/sermons";

describe("Sermon drafts", () => {
  it("requires a visible title and cleans the editable fields", () => {
    expect(() => cleanSermonDraft({ title: "  ", theme: "", scripture: "", content: "" })).toThrow(
      "Dê um título",
    );
    expect(
      cleanSermonDraft({
        title: "  Fé  ",
        theme: " Domingo ",
        scripture: " Salmos 23 ",
        content: " Tópico 1 \n\nTópico 2 ",
      }),
    ).toEqual({
      title: "Fé",
      theme: "Domingo",
      scripture: "Salmos 23",
      content: "Tópico 1 \n\nTópico 2",
    });
  });

  it("accepts complete backup messages and rejects malformed rows", () => {
    const sermon: Sermon = {
      id: "one",
      user_id: "owner",
      title: "A mensagem",
      theme: "Fé",
      scripture: "João 3:16",
      content: "Introdução\n\n1. Primeiro ponto",
      created_at: "2026-12-14T10:00:00Z",
      updated_at: "2026-12-14T10:00:00Z",
    };
    expect(parseSermons([sermon])).toEqual([sermon]);
    expect(() => parseSermons([{ ...sermon, content: null }])).toThrow("inválidas");
    expect(() => parseSermons([{ ...sermon, title: " " }])).toThrow("Dê um título");
  });
});

describe("Pulpit reading controls", () => {
  it("keeps the font within readable limits", () => {
    expect(clampPulpitFontSize(12)).toBe(20);
    expect(clampPulpitFontSize(72)).toBe(64);
    expect(clampPulpitFontSize(32)).toBe(32);
  });

  it("formats short and long preaching times", () => {
    expect(formatPulpitDuration(0)).toBe("00:00");
    expect(formatPulpitDuration(65)).toBe("01:05");
    expect(formatPulpitDuration(3661)).toBe("01:01:01");
  });
});
