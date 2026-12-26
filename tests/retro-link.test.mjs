import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromium } from "playwright-core";

// Only for this feasibility study. No game files or app accounts involved.
// https://github.com/Spuds0588/mgba-splitscreen (MPL 2.0), browser core only.
const revision = "a8cb708e04be7d0ba8eabfd6b44349a43bc59607";
async function artifact(ext, expected) {
  const url = "https://raw.githubusercontent.com/Spuds0588/mgba-splitscreen/" + revision
    + "/mgba-splitscreen/web/mgba-splitscreen-web." + ext;
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, 200);
  const data = Buffer.from(await response.arrayBuffer());
  assert.equal(createHash("sha256").update(data).digest("hex"), expected);
  return data;
}

// Original ARM probe. Each console sends its A button as a 16-bit color.
// The backdrop is the OR of SIOMULTI0 and SIOMULTI1, so a yellow result
// requires two different values to travel over the emulated serial bus.
function rom() {
  const buf = Buffer.alloc(32768);
  buf.writeUInt32LE(0xea00002e);
  buf.write("LINKLAB", 0xa0);
  buf[178] = 150;
  buf[189] = -25 - buf.subarray(160, 189).reduce((a,b) => a + b, 0);
  const code = [
    0xe3a00301, // r0 io
    0xe3a01000,
    0xe1c010b0, // enable mode 0
    0xe3a02405, // r2 palette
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

test("Two linked GBAs in each of two independent WebRTC peers", {timeout: 90000}, async t => {
  const [js, wasm] = await Promise.all([
    artifact("js", "a1876c78a8e01b3f443682c5f26b3cee0d786b07a590cba0905f91cd08052e59"),
    artifact("wasm", "fabe384a48841445ce821ab079e7a22f2752f791ca2cec8017c6df01d2bbf94b"),
  ]);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" });
  t.after(() => browser.close());
  const [host, guest] = await Promise.all([browser.newPage(), browser.newPage()]);
  await Promise.all([host, guest].map(async (page,index) => {
    page.on("pageerror", err => console.error(err.message));
    // No app context, cookies, signaling service or network access from the fixture.
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url === "https://link.test/") return route.fulfill({ contentType:"text/html", body:"<title>Lab</title>" });
      if (url === "https://link.test/core.wasm") return route.fulfill({contentType:"application/wasm",body:wasm});
      return route.abort();
    });
    await page.goto("https://link.test/");
    await page.addScriptTag({content:js.toString()});
    await page.evaluate(async ({index,bytes}) => {
      const m = await window.MgbaSplitScreenWasm({ locateFile: () => "/core.wasm" });
      m._mgs_init(2);
      const ptr = m._malloc(bytes.length);
      m.HEAPU8.set(bytes, ptr);
      if (m._mgs_load_rom(ptr,bytes.length) !== 0) throw Error("Cartridge rejected");
      m._free(ptr);
      window.screenColors = [];
      window.step = (frame, first, second) => {
        if (frame !== window.screenColors.length) throw Error("Unexpected frame sequence");
        m._mgs_set_keys(0, first);
        m._mgs_set_keys(1, second);
        m._mgs_run_frame();
        const pixel = m._mgs_get_video(index);
        window.screenColors.push(m.HEAPU8.slice(pixel, pixel+3).join(","));
      };
      const pc = window.pc = new RTCPeerConnection({iceServers: []});
      const setup = channel => {
        window.channel = channel;
        channel.onmessage = ({data}) => {
          const packet = JSON.parse(data);
          if (index === 0) {
            const [frame, other] = packet;
            const local = Number(frame >= 20 && frame < 60);
            window.step(frame, local, other);
            channel.send(JSON.stringify([frame, local, other]));
          } else {
            window.step(...packet);
          }
        };
      };
      if (index === 0) setup(pc.createDataChannel("link", {ordered:true}));
      else pc.ondatachannel = e => setup(e.channel);
      window.describe = async remote => {
        if (remote) await pc.setRemoteDescription(remote);
        await pc.setLocalDescription();
        if (pc.iceGatheringState !== "complete") await new Promise(resolve => {
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === "complete") resolve();
          };
        });
        return pc.localDescription.toJSON();
      };
      window.finish = () => { pc.close(); m._mgs_quit(); };
    },{index,bytes:Array.from(rom())});
  }));
  // The test harness relays initial SDP only. Inputs then travel via WebRTC.
  const offer = await host.evaluate(() => window.describe());
  const answer = await guest.evaluate(o => window.describe(o), offer);
  await host.evaluate(a => window.pc.setRemoteDescription(a), answer);
  await Promise.all([host,guest].map(page => page.waitForFunction(() => window.channel?.readyState === "open")));
  await guest.evaluate(() => {
    for (let n=0; n<100; n++) window.channel.send(JSON.stringify([n, Number(n>=40 && n<80)]));
  });
  await guest.waitForFunction(() => window.screenColors.length === 100);
  const frames = await Promise.all([host,guest].map(p => p.evaluate(() => window.screenColors)));
  for (const results of frames) {
    assert.equal(results.length,100);
    assert.deepEqual([19,39,59,79,99].map(i=>results[i]), [
      "0,255,0", "255,255,0", "255,0,0", "255,255,0", "0,255,0"
    ]);
  }
  await Promise.all([host,guest].map(p => p.evaluate(() => window.finish())));
});
