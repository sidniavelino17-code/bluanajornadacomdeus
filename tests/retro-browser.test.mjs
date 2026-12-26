import { test } from "node:test";
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { build, preview } from "vite";
import tailwind from "@tailwindcss/vite";
import { chromium } from "playwright-core";
import JSZip from "jszip";

// Original ARM test program. Backdrop red, green while A is held.
// No commercial cartridge, logo or BIOS is used.
function cartridge() {
  const data = Buffer.alloc(32768);
  data.writeUInt32LE(0xea00002e, 0); // branch to 0xc0
  data.write("BLUANATEST", 0xa0);
  data[0xb2] = 0x96;
  data[0xbd] = -0x19 - data.subarray(0xa0, 0xbd).reduce((sum, value) => sum + value, 0);
  [
    0xe3a00301, // r0 = 0x04000000
    0xe3a01000, // r1 = 0 (enable display, mode 0)
    0xe1c010b0, // DISPCNT
    0xe3a02405, // r2 = 0x05000000 (background palette)
    0xe5903130, // r3 = KEYINPUT
    0xe3130001, // test A
    0x13a0401f, // red
    0x03a04e3e, // green
    0xe1c240b0, // set backdrop
    0xeafffff9, // repeat from KEYINPUT
  ].forEach((word, index) => data.writeUInt32LE(word, 0xc0 + 4 * index));
  return data;
}

const executablePath = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", chromium.executablePath()].find(p => p && existsSync(p));
test("BluAna Retro · senha, ZIP, execução, controle A e bloqueio", {
  timeout: 90000,
  skip: !executablePath && !process.env.CI,
}, async t => {
  const root = await mkdtemp(path.resolve(".retro-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, "index.html"), '<link rel="icon" href="data:,"><meta name="viewport" content="width=device-width"><div id="root"></div><script type="module" src="./main.tsx"></script>');
  await writeFile(path.join(root, "main.tsx"), `
    import React from "react";
    import "@/styles.css";
    import { createRoot } from "react-dom/client";
    import { Retro } from "@/components/retro";
    createRoot(document.getElementById("root")).render(<Retro email="teste@example.org" onPlay={() => {}} />);
  `);
  const config = { root, configFile: false, logLevel: "warn", resolve: { alias: { "@": path.resolve("src") } } };
  await build({ ...config, plugins: [tailwind()], build: { reportCompressedSize: false } });
  const server = await preview({ ...config, preview: { host: "127.0.0.1", port: 0, open: false } });
  t.after(() => server.httpServer.close());
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true });
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => console.error(error.message));
  page.on("console", msg => { if (msg.type() === "error") console.log(msg.type(), msg.text().slice(0, 300)); });
  page.on("response", r => { if (!r.ok()) console.error(r.url(), r.status()); });
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port);
  const button = name => page.getByRole("button", { name, exact: true });
  const password = "test-only-local";
  await button("Abrir BluAna Retro").click();
  await page.getByLabel("Crie sua senha").fill(password);
  await page.getByLabel("Confirme a senha").fill(password);
  await button("Criar senha e entrar").click();
  const input = page.locator('input[type="file"]');
  const rom = cartridge();
  const zip = new JSZip().file("pasta/teste.gba", rom);
  const uploadZip = async archive => input.setInputFiles({
    name: "teste.zip", mimeType: "application/zip",
    buffer: await archive.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
  });
  await input.setInputFiles({ name: "invalido.gba", mimeType: "application/octet-stream", buffer: Buffer.alloc(256) });
  await page.getByText("Cabeçalho GBA inválido.").waitFor();
  await uploadZip(new JSZip().file("a.gba", rom).file("b.gba", rom));
  await page.getByText(/exatamente um jogo/).waitFor();
  await uploadZip(zip);
  await button("Jogar").waitFor();
  await button("Fechar").click();
  await button("Abrir BluAna Retro").click();
  await page.getByLabel("Senha de acesso").fill("incorreta");
  await button("Desbloquear").click();
  await page.getByText("Senha incorreta.").waitFor();
  assert.equal(await button("Jogar").count(), 0);
  await page.getByLabel("Senha de acesso").fill(password);
  await button("Desbloquear").click();
  await button("Jogar").click();
  const pixel = channel => page.waitForFunction(i => {
    const canvas = document.querySelector("canvas");
    if (document.querySelector('[role="alert"]')) throw Error(document.body.innerText);
    const rgb = canvas?.getContext("2d").getImageData(0, 0, 1, 1).data;
    return rgb && rgb[i] > 220 && rgb[1-i] < 30;
  }, channel).catch(async error => {
    console.log("GBA status", await page.evaluate(() => {
      const c = document.querySelector("canvas");
      return [document.body.innerText, document.visibilityState, c?.width, c?.height,
        c && Array.from(c.getContext("2d").getImageData(0, 0, 1, 1).data),
        performance.getEntriesByType("resource").map(e => e.name.slice(0, 120))];
    }));
    throw error;
  });
  await pixel(0);
  const dialog = page.getByRole("dialog");
  for (const width of [320, 360, 430]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  }
  await button("A").scrollIntoViewIfNeeded();
  const a = await button("A").boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await pixel(1);
  await page.mouse.up();
  await pixel(0);
  await button("Pausar").click();
  await button("Continuar").click();
  await button("Fechar").click();
  await button("Abrir BluAna Retro").click();
  await page.getByLabel("Senha de acesso").waitFor();
  assert.equal(await page.locator("canvas").count(), 0);
});
