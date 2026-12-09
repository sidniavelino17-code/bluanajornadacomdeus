import { describe, expect, it } from "vitest";

import { parseLyrics } from "@/lib/lyrics";
import { FJU_CATEGORIES, MEETINGS, STANDARD_CATEGORIES, categoriesFor, songsForMeeting } from "@/lib/meetings";
import { moveItem, nextIndex, prevIndex } from "@/lib/queue";

describe("separação por reunião", () => {
  const songs = [
    { title: "A", meetings: ["prosperidade"] },
    { title: "B", meetings: ["corrente-70", "prosperidade"] },
    { title: "C", meetings: ["fju"] },
    { title: "D", meetings: [] },
  ];

  it("mostra só as músicas vinculadas à reunião aberta", () => {
    expect(songsForMeeting(songs, "corrente-70").map((s) => s.title)).toEqual(["B"]);
  });

  it("uma música vinculada a duas reuniões aparece nas duas", () => {
    expect(songsForMeeting(songs, "prosperidade").map((s) => s.title)).toEqual(["A", "B"]);
  });

  it("músicas da FJU ficam separadas das outras reuniões", () => {
    expect(songsForMeeting(songs, "fju").map((s) => s.title)).toEqual(["C"]);
  });
});

describe("reuniões e categorias", () => {
  it("lista as oito reuniões na ordem pedida", () => {
    expect(MEETINGS.map((m) => m.name)).toEqual([
      "Prosperidade com Deus",
      "Corrente dos 70",
      "Estudo da Palavra",
      "Terapia do Amor",
      "Ponto de Luz",
      "Jejum Coletivo",
      "Reunião da Família",
      "FJU Encontro Jovem",
    ]);
  });

  it("FJU usa categorias próprias e as demais usam as seis padrão", () => {
    const fju = MEETINGS.find((m) => m.id === "fju")!;
    const seg = MEETINGS.find((m) => m.id === "prosperidade")!;
    expect(categoriesFor(fju)).toBe(FJU_CATEGORIES);
    expect(categoriesFor(seg).map((c) => c.label)).toEqual(STANDARD_CATEGORIES.map((c) => c.label));
    expect(STANDARD_CATEGORIES.map((c) => c.label)).toEqual([
      "Antes da Reunião",
      "Início da Reunião",
      "Primícias",
      "Busca",
      "Pós-Busca",
      "Fundos de Oração",
    ]);
  });
});

describe("marcações na letra", () => {
  it("destaca [Refrão] e mantém o texto ao redor", () => {
    expect(parseLyrics("[Refrão]\nDeus soberano [Fundo] aleluia")).toEqual([
      [{ marker: true, text: "Refrão" }],
      [
        { marker: false, text: "Deus soberano " },
        { marker: true, text: "Fundo" },
        { marker: false, text: " aleluia" },
      ],
    ]);
  });
});

describe("sequência de reprodução", () => {
  const base = { length: 3, shuffle: false, repeat: "off" as const };

  it("avança para a próxima e para no fim sem repetição", () => {
    expect(nextIndex({ ...base, index: 0 })).toBe(1);
    expect(nextIndex({ ...base, index: 2 })).toBeNull();
  });

  it("volta ao início quando repetir tudo está ligado", () => {
    expect(nextIndex({ ...base, index: 2, repeat: "all" })).toBe(0);
  });

  it("no aleatório nunca repete a mesma faixa em seguida", () => {
    for (const random of [0, 0.3, 0.6, 0.99]) {
      expect(nextIndex({ ...base, index: 1, shuffle: true, random })).not.toBe(1);
    }
  });

  it("anterior fica na primeira faixa", () => {
    expect(prevIndex({ ...base, index: 2 })).toBe(1);
    expect(prevIndex({ ...base, index: 0 })).toBe(0);
  });

  it("reordena movendo um item", () => {
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });
});
