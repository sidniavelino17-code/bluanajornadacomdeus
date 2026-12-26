// Lazy import from the console. Both runtime assets are served by BluAna.
import MgbaSDK, { type MgbaPlay } from "@wasm-gaming/mgba-wasm";
import jsUrl from "../../node_modules/@wasm-gaming/mgba-wasm/dist/mgba/mgba.js?url";
import wasmUrl from "../../node_modules/@wasm-gaming/mgba-wasm/dist/mgba/mgba.wasm?url";
import type { RetroGame } from "./retro-library";

export async function boot(canvas: HTMLCanvasElement, game: RetroGame, owner: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(owner));
  const account = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
  const play = await new MgbaSDK()
    .config({ jsUrl: new URL(jsUrl, document.baseURI).href, wasmUrl: new URL(wasmUrl, document.baseURI).href })
    .options({ system: "gba", aspect: "native", volume: 0.6 })
    .storage({ namespace: "bluana/" + account + "/" + game.id })
    .assets({ rom: () => game.rom.arrayBuffer() })
    .mount(canvas)
    .start();
  return play as MgbaPlay;
}
