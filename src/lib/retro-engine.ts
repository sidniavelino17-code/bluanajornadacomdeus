// Use the local mGBA WebAssembly interface directly. Video must start even if
// the browser has no audio device or has suspended Web Audio.
import jsUrl from "../../node_modules/@wasm-gaming/mgba-wasm/dist/mgba/mgba.js?url";
import wasmUrl from "../../node_modules/@wasm-gaming/mgba-wasm/dist/mgba/mgba.wasm?url";
import { readSave, writeSave, type RetroGame } from "./retro-library";

interface Core {
  HEAPU8: Uint8Array;
  HEAP16: Int16Array;
  _malloc(size: number): number;
  _free(pointer: number): void;
  _mgbawasm_init(): void;
  _mgbawasm_load(ptr: number, size: number, bios: number, length: number, platform: number, model: number, skip: number): number;
  _mgbawasm_reset(): void;
  _mgbawasm_run_frame(): void;
  _mgbawasm_state_size(): number;
  _mgbawasm_state_save(ptr: number): number;
  _mgbawasm_state_load(ptr: number): number;
  _mgbawasm_video_ptr(): number;
  _mgbawasm_set_keys(mask: number): void;
  _mgbawasm_sample_rate(): number;
  _mgbawasm_read_audio(ptr: number, frames: number): number;
  _mgbawasm_sram_save(): number;
  _mgbawasm_sram_ptr(): number;
  _mgbawasm_sram_load(ptr: number, length: number): number;
  _mgbawasm_unload(): void;
}

type Factory = (options: { locateFile: (file: string) => string }) => Promise<Core>;
let loader: Promise<Factory> | undefined;

function loadFactory() {
  if (loader) return loader;
  loader = new Promise<Factory>((resolve, reject) => {
    const script = document.createElement("script");
    const timer = setTimeout(failed, 20000);
    function failed() {
      clearTimeout(timer);
      script.remove();
      loader = undefined;
      reject(Error("Não foi possível carregar o emulador."));
    }
    script.src = jsUrl;
    script.onerror = failed;
    script.onload = () => {
      clearTimeout(timer);
      const factory = (window as Window & { createMgbaModule?: Factory }).createMgbaModule;
      if (factory) resolve(factory);
      else failed();
    };
    document.head.appendChild(script);
  });
  return loader;
}

function copyToCore(core: Core, data: Uint8Array, run: (ptr: number) => number) {
  const ptr = core._malloc(data.length);
  if (!ptr) throw Error("Memória insuficiente.");
  try {
    core.HEAPU8.set(data, ptr);
    if (!run(ptr)) throw Error("Falha ao ler o cartucho ou a partida.");
  } finally { core._free(ptr); }
}

function snapshot(core: Core) {
  const length = core._mgbawasm_state_size();
  const ptr = core._malloc(length);
  if (!ptr) throw Error("Memória insuficiente.");
  try {
    if (!core._mgbawasm_state_save(ptr)) throw Error("Erro ao salvar.");
    return core.HEAPU8.slice(ptr, ptr + length);
  } finally { core._free(ptr); }
}

export async function boot(canvas: HTMLCanvasElement, game: RetroGame, owner: string, warn: (message: string) => void) {
  const context = canvas.getContext("2d");
  if (!context) throw Error("Tela indisponível.");
  const [create, data, saved] = await Promise.all([loadFactory(), game.rom.arrayBuffer(), readSave(owner, game.id)]);
  const core = await create({ locateFile: file => file.endsWith(".wasm") ? wasmUrl : new URL(file, document.baseURI).href });
  core._mgbawasm_init();
  copyToCore(core, new Uint8Array(data), ptr => core._mgbawasm_load(ptr, data.byteLength, 0, 0, 0, 0, 1));
  if (saved) {
    // The core can report success before it has detected the cartridge's save
    // hardware. Restore the detected type, then cold boot with the in-game save.
    if (saved.state.length !== core._mgbawasm_state_size()) throw Error("Formato de partida incompatível.");
    copyToCore(core, saved.state, ptr => core._mgbawasm_state_load(ptr));
    core._mgbawasm_reset();
    copyToCore(core, saved.bytes, ptr => core._mgbawasm_sram_load(ptr, saved.bytes.length));
    const size = core._mgbawasm_sram_save();
    const start = core._mgbawasm_sram_ptr();
    if (size !== saved.bytes.length || !saved.bytes.every((b, i) => core.HEAPU8[start + i] === b)) {
      throw Error("Não foi possível recuperar a partida.");
    }
  }
  const frame = context.createImageData(240, 160);
  const soundBuffer = core._malloc(4096 * 4);
  let audio: AudioContext | undefined;
  try { audio = new AudioContext(); } catch { /* Allow silent play. */ }
  let nextSound = 0;

  function sound() {
    if (!soundBuffer) return;
    const count = core._mgbawasm_read_audio(soundBuffer, 4096);
    if (!audio || !count || audio.state !== "running" || nextSound > audio.currentTime + 0.12) return;
    const rate = core._mgbawasm_sample_rate();
    if (rate < 8000 || rate > 96000) return;
    const buffer = audio.createBuffer(2, count, rate);
    for (let channel = 0; channel < 2; channel++) {
      const dest = buffer.getChannelData(channel);
      for (let i = 0; i < count; i++) dest[i] = core.HEAP16[soundBuffer / 2 + i * 2 + channel]! / 65536;
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    if (nextSound < audio.currentTime) nextSound = audio.currentTime + 0.04;
    source.start(nextSound);
    nextSound += buffer.duration;
  }

  let previous = saved?.bytes;
  let writes = Promise.resolve();
  function flush() {
    const length = core._mgbawasm_sram_save();
    const ptr = core._mgbawasm_sram_ptr();
    if (!ptr || length <= 0) return;
    const bytes = core.HEAPU8.slice(ptr, ptr + length);
    if (previous?.length === length && previous.every((b, i) => b === bytes[i])) return;
    let state: Uint8Array;
    try {
      state = snapshot(core);
    } catch {
      warn("Memória insuficiente para salvar a partida.");
      return;
    }
    previous = bytes;
    writes = writes.then(async () => {
      await writeSave(owner, game.id, { state, bytes });
    }).catch(() => {
      previous = undefined;
      warn("Não foi possível guardar a partida neste navegador.");
    });
  }

  let paused = true;
  let request = 0;
  let nextFrame = 0;
  const period = 1000 / 59.7275;
  function render(now: number) {
    if (paused) return;
    nextFrame = Math.max(now - 2 * period, nextFrame);
    if (now >= nextFrame) {
      while (now >= nextFrame) {
        core._mgbawasm_run_frame();
        sound();
        nextFrame += period;
      }
      const start = core._mgbawasm_video_ptr();
      frame.data.set(core.HEAPU8.subarray(start, start + frame.data.length));
      context!.putImageData(frame, 0, 0);
    }
    request = requestAnimationFrame(render);
  }
  function resume() {
    if (!paused) return;
    paused = false;
    nextFrame = performance.now();
    void audio?.resume().catch(() => {});
    request = requestAnimationFrame(render);
  }
  function pause() {
    if (paused) return;
    paused = true;
    cancelAnimationFrame(request);
    core._mgbawasm_set_keys(0);
    void audio?.suspend().catch(() => {});
    flush();
  }

  const timer = setInterval(flush, 10000);
  resume();
  return {
    pause, resume,
    input(mask: number) {
      if (paused) return;
      if (mask && audio?.state === "suspended") void audio.resume().catch(() => {});
      core._mgbawasm_set_keys(mask);
    },
    async destroy() {
      clearInterval(timer);
      pause();
      core._free(soundBuffer);
      core._mgbawasm_unload();
      void audio?.close().catch(() => {});
      await writes;
    },
  };
}
