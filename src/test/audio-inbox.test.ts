import { describe, it, expect } from "vitest";
import { allowed, audioTitle, ticketPattern } from "@/lib/audio-inbox";

describe("caixa de entrada musical", () => {
  it("aceita áudio pelo tipo ou pela extensão do arquivo compartilhado", () => {
    expect(allowed({name:"louvor.MP3",size:42,type:"application/octet-stream"},500)).toBe(true);
    expect(allowed({name:"faixa",size:42,type:"audio/ogg"},500)).toBe(true);
  });
  it("recusa arquivos vazios, links e áudios além do limite", () => {
    expect(allowed({name:"teste.mp3",size:0,type:"audio/mpeg"},500)).toBe(false);
    expect(allowed({name:"link.txt",size:100,type:"text/plain"},500)).toBe(false);
    expect(allowed({name:"teste.wav",size:500*1048576+1,type:"audio/wav"},500)).toBe(false);
  });
  it("preserva acentos e pontos internos do título", () => {
    expect(audioTitle("Oração_1.2.m4a")).toBe("Oração 1.2");
  });
  it("identifica somente os retornos do compartilhamento", () => {
    expect(ticketPattern.test("entrada-05163656-5256-4418-9273-90d42cfef604")).toBe(true);
    expect(ticketPattern.test("entrada-user:outra-conta")).toBe(false);
    expect(ticketPattern.test("entrada-invalido")).toBe(true);
  });
});
