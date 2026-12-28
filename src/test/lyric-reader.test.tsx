import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {LiveLyrics,LyricLibrary} from "@/components/lyric-reader";
import {indexCues,lyricPosition,timeline,stamp,localText,lyricKey,save,importText} from "@/lib/lyric-sheet";
import type {Song} from "@/lib/library";

const song = {id:"a",user_id:"owner",title:"Teste",category:"corinhos",artist:"Grupo",lyrics:"[00:01]A\n[00:04]B"} as Song;
const player = {current:song,variant:"voz",prayerBackground:null as Song|null,isPlaying:true,pause:vi.fn(),toggle:vi.fn(),seek:vi.fn(),playQueue:vi.fn()};
const progress = {currentTime:2};
vi.mock("@/lib/player",()=>({usePlayer:()=>player,useProgress:()=>progress}));
beforeEach(()=>{
  localStorage.clear();
  player.current=song;
  player.variant="voz";
  player.isPlaying=true;
  player.prayerBackground=null;
  progress.currentTime=2;
});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.clearAllMocks();});
function click(name:string|RegExp) {fireEvent.click(screen.getByRole("button",{name}));}
function live(){return <LiveLyrics song={player.current} version="voz" email="test" compact/>;}
it("expande repetições, metadados, frações e ajustes LRC",()=>{
  expect(timeline("[ar:Teste]\r\n[offset:+200]\n[00:05][00:01.50]A\n[00:03]B")).toEqual([
    {time:1.3,text:"A"},{time:2.8,text:"B"},{time:4.8,text:"A"}]);
  expect(stamp(59.999)).toBe("[01:00.00]");
});
it("preserva versos sem marcação e seções",()=>{
  expect(timeline("[Refrão]\n[00:02]A\nB\n[00:60]C").map(l=>l.text)).toEqual(["[Refrão]","A","B","[00:60]C"]);
});
it("valida arquivo antes da substituição",async()=>{
  const file=(name:string,value:string)=>({name,size:value.length,text:async()=>value}) as File;
  expect(await importText(file("a.TXT","A\r\nB"))).toBe("A\nB");
  expect(await importText(file("a.lrc","[00:01]A"))).toBe("[00:01]A");
  await expect(importText(file("a.zip","A"))).rejects.toThrow();
  await expect(importText(file("a.txt","A".repeat(20001)))).rejects.toThrow();
});
it("mantém o verso durante fundo e acompanha a retomada sem comandos de áudio",()=>{
  const view=render(live());
  click(/Modo púlpito/);
  const dialog=screen.getByRole("dialog");
  const current=()=>dialog.querySelector('[aria-current="true"]')?.textContent;
  expect(current()).toBe("A");
  player.prayerBackground=song;
  progress.currentTime=8;
  view.rerender(live());
  expect(current()).toBe("A");
  player.prayerBackground=null;
  view.rerender(live());
  expect(current()).toBe("B");
  click("Editar letra");
  fireEvent.change(screen.getByRole("textbox"),{target:{value:"Nova"}});
  player.current={...song,id:"b"};
  view.rerender(live());
  expect(localText(song,"voz","test")).toBe("Nova");
  expect(localText(player.current,"voz","test")).toBeNull();
  click("Fechar letra");
  for (const command of [player.toggle,player.seek,player.playQueue,player.pause]) expect(command).not.toHaveBeenCalled();
});
it("permite pausar só por comando explícito e marcar a linha",()=>{
  render(live());
  click(/Modo púlpito/);
  click("Editar letra");
  const editor=screen.getByRole("textbox") as HTMLTextAreaElement;
  editor.setSelectionRange(0,0);
  click(/Marcar /);
  expect(editor.value).toBe("[00:02.00]A\n[00:04]B");
  expect(player.pause).not.toHaveBeenCalled();
  click("Pausa imediata");
  expect(player.pause).toHaveBeenCalledTimes(1);
});
it("consulta e favorita sem tocar e separa versões e contas",()=>{
  save("bluana:corinho-lyrics:v1:test:a:voz","Legado");
  render(<LyricLibrary songs={[song]} email="test"/>);
  click("Biblioteca de letras");
  click("Favoritar Teste");
  click(/Favoritas/);
  click(/^Teste/);
  const dialog=within(screen.getByRole("dialog"));
  expect(dialog.getByText("Legado")).toBeTruthy();
  fireEvent.change(dialog.getByRole("combobox"),{target:{value:"fundo"}});
  click("Editar letra");
  fireEvent.change(dialog.getByRole("textbox"),{target:{value:"Local"}});
  expect(localText(song,"fundo","test")).toBe("Local");
  expect(localText(song,"voz","test")).toBe("Legado");
  expect(localText({...song,user_id:"other"},"fundo","other")).toBeNull();
  expect(player.playQueue).not.toHaveBeenCalled();
});
it("avisa se o armazenamento estiver cheio",()=>{
  vi.spyOn(Storage.prototype,"setItem").mockImplementation(()=>{throw Error();});
  expect(save(lyricKey(song,"voz"),"A")).toBe(false);
  render(live());
  click(/Modo púlpito/);
  click("Editar letra");
  fireEvent.change(screen.getByRole("textbox"),{target:{value:"Nova"}});
  expect(screen.getByRole("status").textContent).toContain("Falha");
});

it("isola erros de renderização e permite nova tentativa sem mexer no som",()=>{
  vi.spyOn(console,"error").mockImplementation(()=>{});
  player.current={...song,lyrics:null as unknown as string};
  const view=render(<LiveLyrics song={player.current} version="voz" email="test"/>);
  expect(screen.getByText(/Letras indisponíveis/)).toBeTruthy();
  player.current=song;
  view.rerender(live());
  click(/Tentar novamente/);
  expect(screen.getByText(/Modo púlpito/)).toBeTruthy();
  expect(player.pause).not.toHaveBeenCalled();
});


function inline() {
  return <LiveLyrics song={player.current} version="voz" email="test" fontSize={22}/>;
}

function current() {
  return screen.getByRole("region",{name:"Letra completa"}).querySelector('[aria-current="true"]')?.textContent;
}

it("antecipa três segundos na letra inteira, inclusive antes da primeira entrada",()=>{
  player.current={...song,lyrics:"[00:06]A\n[00:11]B"};
  const view=render(inline());
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(current()).toBeUndefined();
  expect(screen.queryByText(/Próximo verso/)).toBeNull();
  progress.currentTime=3;
  view.rerender(inline());
  expect(screen.getByText("Próximo verso · 3 s")).toBeTruthy();
  expect(screen.getAllByText("A")).toHaveLength(1);
  progress.currentTime=6;
  view.rerender(inline());
  expect(current()).toBe("A");
  expect(screen.queryByText(/Próximo verso/)).toBeNull();
  progress.currentTime=10.8;
  view.rerender(inline());
  expect(screen.getByText("Próximo verso · 1 s")).toBeTruthy();
  expect(current()).toBe("A");
  progress.currentTime=11;
  view.rerender(inline());
  expect(current()).toBe("B");
  expect(screen.queryByText(/Próximo verso/)).toBeNull();
});

it("guarda a antecipação desligada e a correção nas duas telas sem mover o áudio",()=>{
  render(inline());
  expect(screen.getByText("Próximo verso · 2 s")).toBeTruthy();
  click("Ajustar sincronização");
  fireEvent.change(screen.getByRole("slider",{name:/Antecipação/}),{target:{value:"0"}});
  expect(screen.queryByText(/Próximo verso/)).toBeNull();
  fireEvent.change(screen.getByRole("slider",{name:/Correção/}),{target:{value:"2"}});
  expect(current()).toBe("B");
  click(/Modo púlpito/);
  expect(current()).toBe("B");
  click("Ajustar sincronização");
  expect((screen.getByRole("slider",{name:/Antecipação/}) as HTMLInputElement).value).toBe("0");
  click("Zerar correção");
  expect(current()).toBe("A");
  click("Fechar letra");
  expect(current()).toBe("A");
  expect(screen.queryByText(/Próximo verso/)).toBeNull();
  expect(player.seek).not.toHaveBeenCalled();
  expect(player.pause).not.toHaveBeenCalled();
});

it("congela o verso e a contagem ao mudar de tela durante um fundo rápido",()=>{
  const view=render(inline());
  player.prayerBackground=song;
  progress.currentTime=30;
  view.rerender(inline());
  click(/Modo púlpito/);
  expect(current()).toBe("A");
  expect(screen.getByText("Próximo verso · 2 s")).toBeTruthy();
  click("Fechar letra");
  expect(current()).toBe("A");
  player.prayerBackground=null;
  progress.currentTime=4.5;
  view.rerender(inline());
  expect(current()).toBe("B");
});

it("respeita a posição corrigida na prévia compacta e separa o refrão",()=>{
  save(lyricKey(song,"voz")+":offset","2");
  const view=render(live());
  expect(screen.getByText("B")).toBeTruthy();
  player.variant="refrao";
  view.rerender(<LiveLyrics song={song} version="refrao" email="test" compact/>);
  expect(screen.getByText("A")).toBeTruthy();
  expect(screen.getByText("Próximo em 2 s · B")).toBeTruthy();
});

it("uma pausa instrumental não vira verso vazio e o reinício do refrão refaz a contagem",()=>{
  const lines=timeline("[00:01]A\n[00:02]\n[00:04][Instrumental]\n[00:05]B\n[00:05]C");
  const cues=indexCues(lines);
  expect(lyricPosition(cues,1,3)).toMatchObject({index:0,upcoming:-1,seconds:4});
  expect(lyricPosition(cues,2,3)).toMatchObject({instrumental:true,upcoming:4,seconds:3});
  expect(lyricPosition(cues,5,3)).toMatchObject({index:4,upcoming:-1});
  expect(lyricPosition(cues,0,3)).toMatchObject({index:-1,upcoming:0,seconds:1});
});

it("destaca palavras com tempos LRC ajustados também nas repetições",()=>{
  player.current={...song,lyrics:"[offset:+500]\n[00:02][00:10]<00:02>Um <00:03>Dois"};
  const view=render(inline());
  expect(current()).toBe("Um Dois");
  expect(screen.getByText("Um")).toHaveClass("bg-cyan-200");
  progress.currentTime=2.5;
  view.rerender(inline());
  expect(screen.getByText("Dois")).toHaveClass("bg-cyan-200");
  progress.currentTime=10;
  view.rerender(inline());
  expect(screen.getByText("Um")).toHaveClass("bg-cyan-200");
});

it("permite navegar pela letra e retomar sem mexer no player",()=>{
  render(inline());
  fireEvent.wheel(screen.getByRole("region",{name:"Letra completa"}));
  click("Retomar acompanhamento");
  expect(screen.getByRole("button",{name:"Seguir verso"})).toHaveAttribute("aria-pressed","true");
  expect(player.seek).not.toHaveBeenCalled();
});

it("preserva a leitura de letras sem tempos e não inventa contagem",()=>{
  player.current={...song,lyrics:"Linha sem tempo"};
  render(inline());
  expect(screen.getByText("Linha sem tempo")).toBeTruthy();
  expect(screen.queryByText(/Próximo/)).toBeNull();
  expect(screen.queryByText("Ajustar sincronização")).toBeNull();
  expect(screen.getByRole("button",{name:"Rolar"})).toBeTruthy();
});
