import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { LinkRoom } from "@/lib/retro-link";
import type { RetroGame } from "@/lib/retro-library";
import { RetroConsole } from "./retro-console";

export function RetroOnline({game,back,onPlay}:{game:RetroGame;back:()=>void;onPlay:()=>void}) {
  const room=useRef<LinkRoom|null>(null);
  const [input,setInput]=useState("");
  const [output,setOutput]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,status]=useState("");
  const [sound,setSound]=useState(false);
  const [playing,start]=useState(false);
  const [waiting,wait]=useState(false);
  const [duel,setDuel]=useState(false);
  useEffect(()=>{
    let active=true;
    setDuel(false);
    // Read only the four-byte GBA game code, even for renamed cartridges.
    void game.rom.slice(0xac,0xb0).text().then(code=>{
      if(active) setDuel(code==="AY5E");
    }).catch(()=>{ /* The loader handles unreadable cartridges. */ });
    return ()=>{active=false;room.current?.close();};
  },[game.rom]);
  const [sending,setSending]=useState(false);
  function command(enter:boolean) {
    if(room.current?.duelCommand(enter,()=>setSending(false))) setSending(true);
    else status("Aguarde os dois consoles estarem conectados e sem pausa.");
  }
  function reset(msg="") {
    setSending(false);
    room.current?.close();
    room.current=null;
    setSound(false);start(false);wait(false);setInput("");setOutput("");status(msg);
  }
  async function connect(host:boolean) {
    setBusy(true);status("Preparando conexão…");
    try {
      const current=room.current ?? new LinkRoom(host,game,()=>{
        onPlay();start(true);status("Conectado");setInput("");setOutput("");
      },status,reset);
      room.current=current;
      const code=await current.signal(host&&!output?"":input);
      if(current!==room.current) return;
      setInput("");setOutput(code);wait(!host||!code);
      status(!host||!code?"Aguardando conexão…":"Convite pronto");
    } catch {reset("Falha na conexão. Confira a rede, o código e se os dois usam a mesma versão do jogo.");}
    finally {setBusy(false);}
  }
  if(playing && room.current) return <>
    <p className="text-sm text-primary" role="status">{message}</p>
    <Button variant="outline" aria-pressed={sound} onClick={()=>void room.current?.sound(!sound).then(setSound)}>{sound?"Silenciar":"Ativar som"}</Button>
    {duel && <div className="grid gap-2 rounded-xl border border-primary p-3 text-sm">
      {room.current.host ? <>
        <p>Com Link Battle destacado nos dois menus, toque em Entrar juntos. Cada um escolhe com as setas, sem apertar A. Quando os dois estiverem prontos, confirme juntos. Repita a confirmação após o resultado, se necessário.</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={sending} onClick={()=>command(true)}>Entrar juntos</Button>
          <Button disabled={sending} variant="outline" onClick={()=>command(false)}>Confirmar juntos</Button>
        </div>
      </> : <p>Destaque Link Battle e aguarde quem criou a sala iniciar. Escolha com as setas e avise quando estiver pronto. Quem criou a sala confirma pelos dois. Depois, jogue normalmente.</p>}
      <p>Se travar em “Wait”, os dois podem voltar com B.</p>
    </div>}
    <RetroConsole game={game} owner="" link={room.current} onBack={back}/>
  </>;
  return <div className="grid min-w-0 grid-cols-1 gap-3 text-sm">
    <h3 className="font-bold">Online · dois jogadores · experimental</h3>
    <p className="break-all">{game.name}</p>
    <p>Usem a mesma versão do jogo. Cada um começa do zero, sem precisar de arquivo .sav. O progresso online é temporário e os salvamentos individuais ficam separados.</p>
    {duel && <p role="note" className="rounded-lg border border-primary p-3">
      The Eternal Duelist Soul · No Link Battle, quem cria a sala controla a entrada e a confirmação inicial dos dois jogadores. Usem os botões sincronizados para evitar a espera em “Wait”.
    </p>}
    <p>Compartilhe os códigos só com alguém de confiança. A conexão direta pode revelar seu IP ao outro jogador e usa STUN do Google. O jogo fica no aparelho.</p>
    {!output && !waiting && <Button disabled={busy} onClick={()=>void connect(true)}>Criar convite</Button>}
    {output && <>
      <label>{waiting?"Envie a resposta a quem convidou":"Envie o convite para seu amigo"}
        <textarea readOnly className="mt-1 w-full rounded-lg border bg-background p-2" value={output} onFocus={e=>e.target.select()}/>
      </label>
      <Button onClick={()=>void navigator.clipboard.writeText(output).then(()=>status("Código copiado."),()=>status("Selecione o código e copie manualmente."))}>Copiar código</Button>
      {typeof navigator.share==="function" && <Button variant="outline" onClick={()=>void navigator.share({text:output}).catch(()=>status("Você pode copiar o código."))}>Compartilhar</Button>}
    </>}
    {!waiting && <>
      <label>{output?"Cole a resposta do seu amigo":"Recebeu um convite? Cole aqui"}
        <textarea className="mt-1 w-full rounded-lg border bg-background p-2" maxLength={32000} value={input} onChange={e=>setInput(e.target.value)}/>
      </label>
      <Button disabled={busy||!input.trim()} onClick={()=>void connect(!!output)}>{output?"Conectar":"Gerar resposta"}</Button>
    </>}
    <p role="status">{message}</p>
    {(output||waiting) && <Button variant="outline" onClick={()=>reset()}>Cancelar conexão</Button>}
    <Button variant="outline" onClick={back}>Biblioteca</Button>
    <a className="underline text-xs" href="/retro-link/NOTICE.txt" target="_blank" rel="noreferrer">mGBA SplitScreen · código-fonte e licença</a>
  </div>;
}
