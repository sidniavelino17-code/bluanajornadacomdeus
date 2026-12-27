import { RetroOnline } from "./retro-online";
import { useEffect, useState } from "react";
import { Gamepad2, Lock, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { RetroConsole } from "@/components/retro-console";
import { importGame, listGames, removeGame, type RetroGame } from "@/lib/retro-library";

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256"}, key, 256);
  return Array.from(new Uint8Array(bits), v => v.toString(16).padStart(2,"0")).join("");
}

export function Retro({ email, onPlay }: { email: string; onPlay: () => void }) {
  const [open, setOpen] = useState(false);
  const storageKey = "bluana:retro:lock:v1:" + email;
  useEffect(() => {
    function close() { setOpen(false); }
    function changed(event: StorageEvent) {
      if (!event.key || event.key === storageKey) close();
    }
    window.addEventListener("storage", changed);
    window.addEventListener("pagehide", close);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("pagehide", close);
    };
  }, [storageKey]);

  return <>
    <Button variant="outline" className="min-h-11" onClick={() => setOpen(true)}>
      <Gamepad2 /> Abrir BluAna Retro <Lock />
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      {open && <DialogContent className="max-h-[96dvh] w-[calc(100%-1rem)] gap-3 rounded-2xl p-3 sm:p-4 min-[700px]:landscape:max-w-3xl">
        <DialogTitle className="pr-8">BluAna Retro</DialogTitle>
        <DialogDescription className="sr-only">Biblioteca privada de jogos GBA neste aparelho.</DialogDescription>
        <Gate key={storageKey} storageKey={storageKey} onPlay={onPlay} />
      </DialogContent>}
    </Dialog>
  </>;
}

function Gate({ storageKey, onPlay }: { storageKey: string; onPlay: () => void }) {
  const [unlocked, unlock] = useState(false);
  const [online, setOnline] = useState<RetroGame | null>(null);
  const [game, setGame] = useState<RetroGame | null>(null);
  if (!unlocked) return <PasswordForm storageKey={storageKey} onSuccess={() => unlock(true)} />;
  if (online) return <RetroOnline game={online} back={()=>setOnline(null)} onPlay={onPlay}/>;
  if (game) return <RetroConsole game={game} owner={storageKey} onBack={() => setGame(null)} />;
  return <div className="grid gap-3">
    <Library online={setOnline} storageKey={storageKey} play={item => { onPlay(); setGame(item); }} />
    <details className="rounded-xl border p-3">
      <summary className="cursor-pointer">Alterar senha</summary>
      <PasswordForm storageKey={storageKey} changing onSuccess={() => unlock(false)} />
    </details>
    <Button variant="outline" onClick={() => unlock(false)}><Lock /> Bloquear área</Button>
  </div>;
}

function PasswordForm({ storageKey, changing = false, onSuccess }: {
  storageKey: string; changing?: boolean; onSuccess: () => void;
}) {
  const [record] = useState(() => {
    try { return localStorage.getItem(storageKey); } catch { return undefined; }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const creating = record === null && !changing;
  if (record === undefined || (changing && !record)) {
    return <p role="alert">Armazenamento indisponível. Permita o uso de dados locais e reabra esta área.</p>;
  }

  async function submit(form: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setError("");
    const values = new FormData(form);
    try {
      if (record !== null) {
        const data = JSON.parse(record!);
        if (!Array.isArray(data.salt) || data.salt.length !== 16 || typeof data.hash !== "string") throw Error();
        const hash = await derive(String(values.get("current")), new Uint8Array(data.salt));
        if (hash !== data.hash) { setError("Senha incorreta."); return; }
      }
      let replacement = "";
      if (creating || changing) {
        const password = String(values.get("next"));
        if (password.length < 8 || password !== values.get("repeat")) {
          setError("Use pelo menos 8 caracteres e confirme a mesma senha.");
          return;
        }
        const salt = crypto.getRandomValues(new Uint8Array(16));
        replacement = JSON.stringify({ salt: Array.from(salt), hash: await derive(password, salt) });
      }
      if (!form.isConnected) return;
      if (localStorage.getItem(storageKey) !== record) throw Error();
      if (replacement) localStorage.setItem(storageKey, replacement);
      onSuccess();
    } catch {
      setError("Não foi possível verificar a senha. Feche e reabra esta área em uma conexão segura.");
    } finally {
      form.reset();
      setBusy(false);
    }
  }

  function field(name: string, label: string) {
    return <label className="grid gap-1 text-sm">{label}
      <input type="password" name={name} required maxLength={128} disabled={busy}
        autoComplete={name === "current" ? "current-password" : "new-password"}
        className="w-full min-w-0 rounded-lg border bg-background p-3 text-base" />
    </label>;
  }
  return <form className="mt-2 grid gap-3" onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
    {!creating && field("current", changing ? "Senha atual" : "Senha de acesso")}
    {(creating || changing) && <>
      {field("next", changing ? "Nova senha" : "Crie sua senha")}
      {field("repeat", "Confirme a senha")}
      <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres. Esta senha protege a tela neste navegador. Os arquivos locais não são criptografados.</p>
    </>}
    {error && <p role="alert" className="text-sm">{error}</p>}
    <Button type="submit" disabled={busy}>{busy ? "Verificando…" : changing ? "Alterar e bloquear" : creating ? "Criar senha e entrar" : "Desbloquear"}</Button>
  </form>;
}

function Library({ storageKey, play, online }: { online: (game: RetroGame) => void; storageKey: string; play: (game: RetroGame) => void }) {
  const [games, setGames] = useState<RetroGame[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    void listGames(storageKey).then(items => {
      if (active) setGames(items);
    }).catch(() => {
      if (active) setStatus("Armazenamento indisponível.");
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [storageKey]);

  async function change(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setStatus("Aguarde…");
    try {
      await action();
      setGames(await listGames(storageKey));
      setStatus(success);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Não foi possível atualizar a biblioteca.");
    } finally { setBusy(false); }
  }
  return <div className="grid min-w-0 grid-cols-1 gap-3">
    <label className="grid min-w-0 gap-2 rounded-xl border border-primary/40 bg-primary/5 p-3 font-semibold">
      Importar jogo
      <input type="file" accept=".gba,.zip" disabled={busy} className="min-h-11 w-full min-w-0 text-sm file:mr-2 file:rounded-lg file:bg-primary file:p-2 file:text-primary-foreground"
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void change(() => importGame(storageKey, file), "Jogo guardado neste aparelho.");
        }} />
    </label>
    <p className="text-xs text-muted-foreground">
      Use cópias próprias. GBA até 32 MB ou ZIP até 40 MB com um único GBA. Limpar os dados do navegador pode apagar jogos e partidas.
    </p>
    <p role="status" className="text-sm [overflow-wrap:anywhere]">{status}</p>
    {games.map(item => <div key={item.id} className="grid min-w-0 grid-cols-[1fr_auto] gap-2 rounded-xl border p-3">
      <strong className="col-span-2 [overflow-wrap:anywhere]">{item.name}</strong>
      <Button disabled={busy} onClick={() => play(item)}><Play /> Jogar</Button>
      <Button variant="outline" disabled={busy} aria-label={"Remover " + item.name} onClick={() => {
        if (confirm("Remover o jogo da biblioteca? O progresso local será mantido para uma nova importação.")) {
          void change(() => removeGame(storageKey, item.id), "Jogo removido.");
        }
      }}><Trash2 /></Button>
      <Button className="col-span-2" variant="outline" disabled={busy} onClick={()=>online(item)}>Online · 2 jogadores</Button>
    </div>)}
    <a className="text-xs text-muted-foreground underline" target="_blank" rel="noreferrer" href="https://github.com/wasm-gaming/mGBA-wasm">mGBA · Código-fonte e licença MPL 2.0</a>
  </div>;
}
