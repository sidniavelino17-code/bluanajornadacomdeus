import { test } from "node:test";
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { build, preview } from "vite";
import tailwind from "@tailwindcss/vite";
import { chromium } from "playwright-core";
import JSZip from "jszip";

// Original ARM probe. Each console sends its A button as a 16-bit color.
// The backdrop is the OR of SIOMULTI0 and SIOMULTI1, so a yellow result
// requires two different values to travel over the emulated serial bus.
function linkProbe() {
  const buf = Buffer.alloc(32768);
  buf.writeUInt32LE(0xea00002e);
  buf.write("LINKLAB", 0xa0);
  buf.write("AY5E", 0xac); // Exercise the compatibility notice with synthetic code only.
  buf[178] = 150;
  buf[189] = -25 - buf.subarray(160, 189).reduce((a,b) => a + b, 0);
  const code = [
    0xe3a00301, // r0 io
    0xe3a01000,
    0xe1c010b0, // enable mode 0
    0xe3a02405, // r2 palette
    // Enable PSG channel 2 and trigger a single test tone.
    0xe3a01080,0xe1c018b4,
    0xe3a01c22,0xe3811077,0xe1c018b0,
    0xe3a01a0f,0xe3811080,0xe1c016b8,
    0xe3a01c86,0xe1c016bc,
    0xe3a01000,
    0xe2803c01, // r3 io +0x100
    0xe1c313b4, // RCNT=0
    0xe3a04a02, // r4 0x2000
    0xe3844003, // fast
    0xe1c342b8, // SIOCNT
    0xe1d352b8, // r5 SIOCNT
    0xe3150080,
    0x1afffffc, // wait busy
    0xe1d362b0, // multi0
    0xe1d372b2, // multi1
    0xe1866007, // OR
    0xe1c260b0,
    0xe5908130, // read keys
    0xe3180001,
    0x03a0901f, // if A send red
    0x13a09e3e, // else green
    0xe1c392ba, // SIOMLT_SEND
    0xe3a0aa01, // delay
    0xe25aa001,
    0x1afffffd,
    0xe205500c, // master & all ready?
    0xe3550008,
    0x03841080,
    0x01c312b8,
    0xeaffffeb
  ];
  code.forEach((v,i) => buf.writeUInt32LE(v, 192 + 4*i));
  return buf;
}

// Original ARM test program. Red at boot, green on A, blue after restoring SRAM.
// No commercial cartridge, logo or BIOS is used.
function cartridge() {
  const data = Buffer.alloc(32768);
  data.writeUInt32LE(0xea00002e, 0); // branch to 0xc0
  data.write("BLUANATEST", 0xa0);
  data.write("SRAM_V113", 0x200);
  data[0xb2] = 0x96;
  data[0xbd] = -0x19 - data.subarray(0xa0, 0xbd).reduce((sum, value) => sum + value, 0);
  [
    0xe3a00301, // r0 = 0x04000000
    0xe3a01000, // r1 = 0 (enable display, mode 0)
    0xe1c010b0, // DISPCNT
    0xe3a02405, // r2 = 0x05000000 (background palette)
    0xe3a0540e, // r5 = 0x0e000000 (cartridge SRAM)
    0xe5d56000, // load saved byte
    0xe356002a, // compare with 42
    0x13a0701f, // default color = red
    0x03a07b1f, // saved color = blue
    0xe5903130, // r3 = KEYINPUT
    0xe3130001, // test A
    0x11a04007, // restore boot color
    0x03a04e3e, // green
    0x03a0602a, // if pressed, r6 = 42
    0x05c56000, // if pressed, store it in cartridge SRAM
    0xe1c240b0, // set backdrop
    0xeafffff7, // repeat from KEYINPUT
  ].forEach((word, index) => data.writeUInt32LE(word, 0xc0 + 4 * index));
  return data;
}

const executablePath = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", chromium.executablePath()].find(p => p && existsSync(p));
test("BluAna Retro · senha, GBA, ZIP, controles por toque, pausa e partida salva", {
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
  const config = { root, publicDir:path.resolve("public"), configFile: false, logLevel: "warn", resolve: { alias: { "@": path.resolve("src") } } };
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
    return rgb && rgb[i] > 220 && rgb[(i + 1) % 3] < 30 && rgb[(i + 2) % 3] < 30;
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
  const touch = await page.context().newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ x: a.x + a.width / 2, y: a.y + a.height / 2 }],
  });
  await pixel(1);
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await pixel(0);
  await button("Pausar").click();
  await button("Continuar").click();
  await button("Biblioteca").click();
  await input.setInputFiles({ name: "direto.gba", mimeType: "application/octet-stream", buffer: rom });
  await page.getByText("direto", { exact: true }).waitFor();
  assert.equal(await button("Jogar").count(), 1);
  await page.getByText("Alterar senha", { exact: true }).click();
  await page.getByLabel("Senha atual").fill(password);
  await page.getByLabel("Nova senha", { exact: true }).fill(password + "2");
  await page.getByLabel("Confirme a senha").fill(password + "2");
  await button("Alterar e bloquear").click();
  await page.getByLabel("Senha de acesso").fill(password);
  await button("Desbloquear").click();
  await page.getByText("Senha incorreta.").waitFor();
  await page.getByLabel("Senha de acesso").fill(password + "2");
  await button("Desbloquear").click();
  await button("Jogar").click();
  await pixel(2);
  await button("Fechar").click();
  await button("Abrir BluAna Retro").click();
  await page.getByLabel("Senha de acesso").waitFor();
  assert.equal(await page.locator("canvas").count(), 0);
  const peers = await Promise.all([0,1].map(async () => {
    const peer = await browser.newPage({viewport:{width:360,height:800}});
    peer.setDefaultTimeout(25000);
    peer.on("pageerror", e=>console.error(e.message));
    // Delay ordered delivery without changing the real WebRTC negotiation.
    await peer.addInitScript(() => {
      const schedule = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        const result=schedule.apply(this,args);
        if(this.buffer.getChannelData(0).some(v=>Math.abs(v)>0.002)) window.heard=true;
        return result;
      };
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function(data) {
        const packet=JSON.parse(data);
        if(packet[0]===2 && window.framesSent) window.framesSent.push(packet.slice(2).join(""));
        const channel = this;
        const deliver = () => { if (channel.readyState === "open") send.call(channel, data); };
        if (window.holdPackets) window.holdPackets.push(deliver);
        else setTimeout(deliver, 60);
      };
    });
    await peer.goto(page.url());
    await peer.getByText("Abrir BluAna Retro").click();
    await peer.getByLabel("Crie sua senha").fill(password);
    await peer.getByLabel("Confirme a senha").fill(password);
    await peer.getByText("Criar senha e entrar").click();
    await peer.locator('input[type=file]').setInputFiles({name:"link.gba",mimeType:"application/octet-stream",buffer:linkProbe()});
    await peer.getByText("Online · 2 jogadores").click();
    await peer.getByRole("note").filter({hasText:"Link Battle"}).waitFor();
    await peer.getByText(/sem precisar de arquivo \.sav/).waitFor();
    return peer;
  }));
  const [host,guest]=peers;
  await guest.locator("textarea").fill("convite inválido");
  await guest.getByText("Gerar resposta").click();
  await guest.getByText(/Falha na conexão/).waitFor();
  await host.getByText("Criar convite").click();
  const invite = await host.locator("textarea[readonly]").inputValue();
  const prefix="BluLink1-";
  const wrong = JSON.parse(Buffer.from(invite.slice(prefix.length),"base64").toString());
  wrong[0]="outro-jogo";
  await guest.locator("textarea").fill(prefix+Buffer.from(JSON.stringify(wrong)).toString("base64"));
  await guest.getByText("Gerar resposta").click();
  await guest.getByText(/Falha na conexão/).waitFor();
  assert.equal(await guest.locator("canvas").count(),0);
  await guest.locator("textarea").fill(await host.locator("textarea[readonly]").inputValue());
  await guest.getByText("Gerar resposta").click();
  await host.locator("textarea:not([readonly])").fill(await guest.locator("textarea[readonly]").inputValue());
  await host.getByRole("button",{name:"Conectar",exact:true}).click();
  const colors = rgb => Promise.all(peers.map(p=>p.waitForFunction(color=>{
    const data=document.querySelector("canvas")?.getContext("2d").getImageData(0,0,1,1).data;
    return data && data.slice(0,3).join(",")===color;
  },rgb)));
  await colors("0,255,0");
  assert.equal(await guest.getByText("Entrar juntos").count(),0);
  await host.evaluate(()=>{window.framesSent=[];});
  await host.getByText("Entrar juntos",{exact:true}).click();
  await host.waitForFunction(()=>window.framesSent.join("").includes("10".repeat(5)+"00".repeat(60)+"01".repeat(5)+"00".repeat(3)));
  await host.getByText("Confirmar juntos",{exact:true}).click();
  await host.waitForFunction(()=>window.framesSent.join("").includes("11".repeat(5)+"00".repeat(3)));
  await colors("0,255,0");
  await Promise.all(peers.map(async p=>{
    await p.getByText("Ativar som",{exact:true}).click();
    await p.waitForFunction(()=>window.heard);
    await p.getByText("Silenciar",{exact:true}).click();
  }));
  await guest.getByRole("button",{name:"Pausar",exact:true}).click();
  await host.getByText("O outro jogador pausou.").waitFor();
  await guest.getByRole("button",{name:"Continuar",exact:true}).click();
  await host.getByText(/Conectado · .* ms/).waitFor();
  await Promise.all(peers.map(p => p.evaluate(() => { window.holdPackets=[]; })));
  await Promise.all(peers.map(p => p.getByText(/Conexão interrompida/).waitFor()));
  await Promise.all(peers.map(p => p.evaluate(() => {
    const queued=window.holdPackets;
    window.holdPackets=null;
    queued.forEach(deliver=>deliver());
  })));
  await Promise.all(peers.map(p => p.getByText(/Conectado · .* ms/).waitFor()));
  await guest.keyboard.down("x");
  await colors("255,255,0");
  await host.keyboard.down("x");
  await colors("255,0,0");
  await guest.keyboard.up("x");
  await host.keyboard.up("x");
  await colors("0,255,0");
  await host.getByRole("button",{name:"Biblioteca",exact:true}).click();
  await host.getByText("Bloquear área").click();
  await host.getByLabel("Senha de acesso").waitFor();
  await guest.getByText(/A outra pessoa saiu|conexão foi perdida/).waitFor();
});
