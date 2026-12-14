import { describe, expect, it } from "vitest";
import { chorusEndAction, variantPosition } from "@/lib/chorus";

describe("refrão ao vivo", () => {
  it("sem opção ativada, toca uma vez e para sem avançar a fila", () => {
    expect(chorusEndAction("refrao", "stop", true)).toBe("stop");
  });
  it("repete apenas quando o operador ativa loop", () => {
    expect(chorusEndAction("refrao", "loop", true)).toBe("loop");
  });
  it("volta ao fundo somente com autorização e arquivo disponível", () => {
    expect(chorusEndAction("refrao", "backing", true)).toBe("backing");
    expect(chorusEndAction("refrao", "backing", false)).toBe("stop");
  });
  it("as opções de refrão não alteram o término da voz ou do fundo", () => {
    expect(chorusEndAction("voz", "backing", true)).toBe("queue");
    expect(chorusEndAction("fundo", "loop", true)).toBe("queue");
  });
  it("o arquivo separado de refrão começa no início", () => {
    expect(variantPosition("voz", "refrao", 120, 0)).toBe(0);
  });
  it("retorna ao ponto anterior, sem somar a duração do refrão", () => {
    expect(variantPosition("refrao", "fundo", 25, 120)).toBe(120);
    expect(variantPosition("refrao", "voz", 25, 120)).toBe(120);
  });
  it("a troca entre voz e fundo mantém a posição", () => {
    expect(variantPosition("voz", "fundo", 120, 0)).toBe(120);
  });
});