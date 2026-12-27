import type { RetroGame } from "./retro-library";

interface Core {
  HEAP16: Int16Array;
  _mgs_set_audio_source(player:number): void;
  _mgs_get_audio(): number;
  _mgs_audio_frames(): number;
  _mgs_get_audio_rate(): number;
  HEAPU8: Uint8Array;
  _mgs_set_fs_assist(enabled:number): void;
  _mgs_init(count: number): void;
  _malloc(bytes: number): number;
  _free(ptr: number): void;
  _mgs_load_rom(ptr: number, bytes: number): number;
  _mgs_run_frame(): void;
  _mgs_set_keys(player: number, mask: number): void;
  _mgs_get_video(player: number): number;
  _mgs_quit(): void;
}
type Factory = () => Promise<Core>;
let loading: Promise<Factory> | undefined;
function load() {
  if (!loading) loading = new Promise((resolve,reject) => {
    const script = document.createElement("script");
    script.src = "/retro-link/mgba-splitscreen-web.js";
    script.onload = () => resolve((window as Window & {MgbaSplitScreenWasm: Factory}).MgbaSplitScreenWasm);
    script.onerror = () => { loading = undefined; reject(Error("Núcleo indisponível.")); };
    document.head.appendChild(script);
  });
  return loading;
}

const signalPrefix = "BluLink1-";
export class LinkRoom {
  private pc = new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});
  private channel?: RTCDataChannel;
  private closed = false;
  private started = false;
  private remoteReady = false;
  private remotePaused = false;
  private localPaused = false;
  private other = 0;
  private frame = 0;
  private acknowledged = -1;
  private draw?: (a:number,b:number) => void;
  private dispose?: () => void;
  private timer = 0;
  private ping = 0;
  private audio?: AudioContext;
  private nextSound = 0;

  private duelInputs: [number,number][] = [];

  duelCommand(enter:boolean, done:()=>void) {
    if(!this.host || !this.draw || !this.remoteReady || this.closed || this.localPaused ||
       this.remotePaused || this.interrupted || this.duelInputs.length) return false;
    // AY5E needs P1 to initialize the cable before P2. Card confirmations
    // instead need the same frame. Only advance on frames sent to both peers.
    const pulse=(frames:number,a:number,b:number)=>{
      for(let i=0;i<frames;i++) this.duelInputs.push([a,b]);
    };
    pulse(3,0,0);
    if(enter){
      pulse(5,1,0);
      pulse(60,0,0);
      pulse(5,0,1);
    } else pulse(5,1,1);
    pulse(3,0,0);
    this.duelDone=done;
    return true;
  }
  private duelDone?:()=>void;

  async sound(enabled:boolean) {
    if(this.closed) return false;
    try {
      if(!enabled) {
        await this.audio?.suspend();
        return false;
      }
      this.audio ??= new AudioContext();
      await this.audio.resume();
      return true;
    } catch {
      this.status("Som indisponível neste navegador.");
      return false;
    }
  }

  private playAudio(m:Core) {
    const offset=m._mgs_get_audio()/2;
    const frames=m._mgs_audio_frames();
    const ctx=this.audio;
    if(!ctx || ctx.state!=="running" || !frames || this.localPaused || this.remotePaused) return;
    const rate=m._mgs_get_audio_rate();
    if(rate<8000 || rate>96000 || this.nextSound>ctx.currentTime+0.16) return;
    const buffer=ctx.createBuffer(2,frames,rate);
    for(let channel=0;channel<2;channel++){
      const data=buffer.getChannelData(channel);
      for(let i=0;i<frames;i++) data[i]=m.HEAP16[offset+i*2+channel]!/65536;
    }
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    source.connect(ctx.destination);
    if(this.nextSound<ctx.currentTime) this.nextSound=ctx.currentTime+0.04;
    source.start(this.nextSound);
    this.nextSound+=buffer.duration;
  }
  private lastPacket = 0;
  private interrupted = false;
  private expiry = 0;
  constructor(readonly host:boolean, private game:RetroGame,
    private connected:()=>void, private status:(text:string)=>void, private ended:(msg:string)=>void) {
    this.expiry=window.setTimeout(()=>this.close("Convite expirado. Crie uma nova sala."),300000);
    this.pc.onconnectionstatechange = () => {
      if(this.pc.connectionState === "failed") this.close("Falha de conexão. Tente outra rede ou crie um novo convite.");
      if(this.pc.connectionState === "disconnected") this.interrupt();
    };
    if(host) this.attach(this.pc.createDataChannel("blu-link-1"));
    else this.pc.ondatachannel = e => this.attach(e.channel);
  }
  private interrupt() {
    if(this.closed || this.interrupted) return;
    this.interrupted=true;
    this.status("Conexão interrompida. Aguardando a rede…");
  }
  async signal(code = "") {
    if(code) {
      const text = code.replace(/\s/g,"");
      if(!text.startsWith(signalPrefix) || text.length>32000) throw Error();
      const [id,type,sdp] = JSON.parse(atob(text.slice(signalPrefix.length)));
      if(id!==this.game.id || type!==(this.host?"answer":"offer") || typeof sdp!=="string") throw Error();
      await this.pc.setRemoteDescription({type,sdp});
      if(this.host) return "";
    }
    await this.pc.setLocalDescription();
    const until = Date.now()+6500;
    while(!this.closed && this.pc.iceGatheringState!=="complete" && Date.now()<until)
      await new Promise(resolve=>setTimeout(resolve,100));
    const desc = this.pc.localDescription;
    if(!desc || !desc.sdp.includes("a=candidate:")) throw Error();
    return signalPrefix+btoa(JSON.stringify([this.game.id,desc.type,desc.sdp]));
  }
  close(msg="") {
    if(this.closed) return;
    this.closed=true;
    this.dispose?.();
    void this.audio?.close().catch(()=>{});
    clearInterval(this.timer);
    clearInterval(this.ping);
    clearTimeout(this.expiry);
    this.channel?.close();
    this.pc.close();
    if(msg) this.ended(msg);
  }
  private send(...parts:number[]) {
    if(this.channel?.readyState==="open" && this.channel.bufferedAmount<65536)
      this.channel.send(JSON.stringify(parts));
    else this.close("A conexão foi perdida. Crie uma nova sala.");
  }
  private attach(ch:RTCDataChannel) {
    if(this.closed || this.channel || ch.label!=="blu-link-1") { ch.close(); return; }
    this.channel=ch;
    ch.onclose=()=>this.close("A outra pessoa saiu ou a conexão terminou.");
    ch.onopen=()=>{
      if(this.closed) return;
      clearTimeout(this.expiry);
      this.lastPacket=Date.now();
      this.connected();
      this.ping=window.setInterval(()=>{
        const now=Date.now();
        const silence=now-this.lastPacket;
        if(silence>20000) return this.close("A conexão foi perdida. Crie uma nova sala.");
        if(silence>3000) this.interrupt();
        this.send(4,now);
      },1000);
    };
    ch.onmessage=e=>{
      try {
        if(typeof e.data!=="string" || e.data.length>90) throw Error();
        const packet = JSON.parse(e.data);
        if(!Array.isArray(packet) || !packet.every(Number.isSafeInteger)) throw Error();
        const [type,n,a,b]=packet;
        this.lastPacket=Date.now();
        if(this.interrupted){
          this.interrupted=false;
          this.status(this.remotePaused?"O outro jogador pausou.":"Conexão recuperada.");
        }
        const mask = (value:number) => value>=0 && value<=1023;
        if(type===0) this.remoteReady=true;
        else if(type===1 && this.host && mask(n)) this.other=n;
        else if(type===2 && !this.host && this.draw && n===this.frame && mask(a) && mask(b)){
          this.draw(a,b);
          this.send(3,this.frame++);
        } else if(type===3 && this.host && n===this.acknowledged+1 && n<this.frame) this.acknowledged=n;
        else if(type===4) this.send(5,n);
        else if(type===5 && !this.remotePaused) this.status("Conectado · "+(Date.now()-n)+" ms");
        else if(type===6) {
          this.remotePaused=!!n;
          this.status(n?"O outro jogador pausou.":"Conectado");
        } else if(type!==5) throw Error();
      } catch { this.close("A partida perdeu a sincronização."); }
    };
  }
  async boot(canvas:HTMLCanvasElement) {
    if(this.started || this.closed) throw Error();
    this.started=true;
    const create=await load();
    const ctx=canvas.getContext("2d");
    if(!ctx || this.closed) throw Error();
    const bytes=new Uint8Array(await this.game.rom.arrayBuffer());
    const m=await create();
    if(this.closed) throw Error();
    m._mgs_init(2);
    this.dispose=()=>{this.draw=undefined; m._mgs_quit();};
    const ptr=m._malloc(bytes.length);
    if(!ptr) throw Error();
    m.HEAPU8.set(bytes,ptr);
    const result=m._mgs_load_rom(ptr,bytes.length);
    m._free(ptr);
    if(result!==0) throw Error();
    // Keep the experimental Four Swords memory workaround off.
    m._mgs_set_fs_assist(0);
    m._mgs_set_audio_source(this.host?1:2);
    const image=ctx.createImageData(240,160);
    this.draw=(a,b)=>{
      m._mgs_set_keys(0,a);
      m._mgs_set_keys(1,b);
      m._mgs_run_frame();
      this.playAudio(m);
      const start=m._mgs_get_video(this.host?0:1);
      image.data.set(m.HEAPU8.subarray(start,start+image.data.length));
      ctx.putImageData(image,0,0);
    };
    let local=0;
    this.send(0);
    if(this.host) this.timer=window.setInterval(()=>{
      if(this.interrupted || !this.remoteReady || this.localPaused || this.remotePaused || this.frame-this.acknowledged>8) return;
      try {
        const [a,b]=this.duelInputs.shift() ?? [local,this.other];
        this.draw?.(a,b);
        this.send(2,this.frame++,a,b);
        if(!this.duelInputs.length && this.duelDone){
          this.duelDone();
          this.duelDone=undefined;
        }
      } catch { this.close("Não foi possível continuar a partida."); }
    },17);
    return {
      input:(value:number)=>{ if(this.host) local=value; else this.send(1,value); },
      pause:()=>{ this.localPaused=true; this.send(6,1); },
      resume:()=>{ this.localPaused=false; this.send(6,0); },
      destroy:async()=>this.close(),
    };
  }
}
