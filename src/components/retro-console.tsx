import { useEffect, useRef, useState } from "react";
import { Pause, Play, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RetroGame } from "@/lib/retro-library";
import type { LinkRoom } from "@/lib/retro-link";
import type { boot } from "@/lib/retro-engine";

type Session = Awaited<ReturnType<typeof boot>>;
// Let the previous session flush its cartridge save before opening another.
let pendingClose = Promise.resolve();

const codes = ["KeyX", "KeyZ", "ShiftRight", "Enter", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "KeyS", "KeyA"];

export function RetroConsole({ game, owner, onBack, link }: {
  link?: LinkRoom;
  game: RetroGame;
  owner: string;
  onBack: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const session = useRef<Session | null>(null);
  const [phase, setPhase] = useState<"loading" | "running" | "paused" | "error">("loading");
  const pointers = useRef(new Map<number | string, string>());
  const [warning, setWarning] = useState("");

  function updateInput() {
    let mask = 0;
    for (const code of pointers.current.values()) mask |= 1 << codes.indexOf(code);
    session.current?.input(mask);
  }

  function releaseAll() {

    pointers.current.clear();
    updateInput();
  }

  function pause() {
    if (!session.current) return;
    releaseAll();
    session.current.pause();
    setPhase("paused");
  }

  useEffect(() => {
    const screen = canvas.current!;
    let cancelled = false;
    const start = pendingClose.then(async () => {
      const { boot } = await import("@/lib/retro-engine");
      if (cancelled) return;
      const play = link ? await link.boot(screen) : await boot(screen, game, owner, setWarning);
      if (cancelled) return play.destroy();
      session.current = play;
      setPhase("running");
      if (document.hidden) pause();
    }).catch(error => {
      console.error("BluAna Retro", error);
      if (!cancelled) setPhase("error");
    });
    function background() {
      if (document.hidden) pause();
    }
    function keyboard(e: KeyboardEvent) {
      if (e.repeat || !codes.includes(e.code) || !session.current) return;
      if (e.type === "keydown" && (e.ctrlKey || e.metaKey || e.altKey)) return;
      if (e.code === "Enter" && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (e.type === "keydown") pointers.current.set(e.code, e.code);
      else pointers.current.delete(e.code);
      updateInput();
    }
    window.addEventListener("keydown", keyboard);
    window.addEventListener("keyup", keyboard);
    document.addEventListener("visibilitychange", background);
    window.addEventListener("blur", pause);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("keyup", keyboard);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", background);
      releaseAll();
      const play = session.current;
      session.current = null;
      play?.pause();
      pendingClose = start.then(() => play?.destroy()).catch(() => undefined);
    };
  }, [game, owner, link]);

  function up(id: number) {
    if (pointers.current.delete(id)) updateInput();
  }

  function key(label: string, code: string, shape = "", name = label) {
    return (
      <button
        type="button"
        aria-label={name}
        disabled={phase !== "running"}
        className={"min-h-11 touch-none select-none rounded-xl border border-sky-300/30 bg-blue-950 px-1 text-sm font-bold text-white shadow-md active:bg-sky-500 disabled:opacity-50 " + shape}
        onContextMenu={e => e.preventDefault()}
        onPointerDown={e => {
          if (e.button !== 0 || phase !== "running") return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, code);
          updateInput();
        }}
        onPointerUp={e => up(e.pointerId)}
        onPointerCancel={e => up(e.pointerId)}
        onLostPointerCapture={e => up(e.pointerId)}
        onClick={e => {
          if (e.detail === 0) {
            pointers.current.set(-1, code);
            updateInput();
            requestAnimationFrame(() => up(-1));
          }
        }}
      >{label}</button>
    );
  }

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" onClick={onBack}><ArrowLeft /> Biblioteca</Button>
        <Button disabled={phase !== "running" && phase !== "paused"} onClick={() => {
          if (phase === "paused") {
            session.current?.resume();
            setPhase("running");
          } else pause();
        }}>{phase === "paused" ? <><Play /> Continuar</> : <><Pause /> Pausar</>}</Button>
      </div>
      <p className="truncate text-sm font-semibold" title={game.name}>{game.name}</p>
      {phase === "error" ? (
        <p role="alert">Não foi possível iniciar o jogo. Confira o arquivo e tente em um navegador atualizado com WebAssembly e áudio disponíveis.</p>
      ) : (
        <div className="grid gap-3 min-[700px]:landscape:grid-cols-[1fr_270px] min-[700px]:landscape:items-center">
          <div className="relative overflow-hidden rounded-xl bg-black">
            <canvas ref={canvas} width={240} height={160} aria-label="Tela do GBA" className="block aspect-[3/2] w-full [image-rendering:pixelated]" />
            {phase !== "running" && <p role="status" className="absolute inset-0 grid place-items-center bg-black/60 text-white">{phase === "loading" ? "Iniciando GBA…" : "Em pausa"}</p>}
          </div>
          <div className="grid touch-none select-none gap-2 rounded-2xl bg-[#061637] p-2">
            <div className="flex justify-between">{key("L", "KeyA", "w-20")}{key("R", "KeyS", "w-20")}</div>
            <div className="flex items-center justify-between gap-1">
              <div className="grid w-[52%] max-w-40 grid-cols-3 gap-0.5">
                {key("↑", "ArrowUp", "col-start-2", "Cima")}
                {key("←", "ArrowLeft", "row-start-2", "Esquerda")}
                {key("→", "ArrowRight", "col-start-3 row-start-2", "Direita")}
                {key("↓", "ArrowDown", "col-start-2 row-start-3", "Baixo")}
              </div>
              <div className="flex gap-1">
                {key("B", "KeyZ", "size-11 translate-y-2 rounded-full bg-blue-700")}
                {key("A", "KeyX", "size-11 -translate-y-2 rounded-full bg-sky-700")}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">{key("Select", "ShiftRight")}{key("Start", "Enter")}</div>
          </div>
        </div>
      )}
      {warning && <p role="alert">{warning}</p>}
      <p className="text-xs text-muted-foreground">
        {link ? "Partida temporária. Sair encerra a conexão." : "Salve pelo menu do jogo antes de sair."} Teclado · setas, X/Z para A/B, A/S para L/R, Enter e Shift direito.
      </p>
    </div>
  );
}
