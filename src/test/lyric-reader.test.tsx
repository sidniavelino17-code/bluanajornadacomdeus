import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {LiveLyrics,LyricLibrary} from "@/components/lyric-reader";
import {timeline,stamp,localText,lyricKey,save,importText} from "@/lib/lyric-sheet";
import type {Song} from "@/lib/library";

const song = {id:"a",user_id:"owner",title:"Teste",category:"corinhos",artist:"Grupo",lyrics:"[00:01]A\n[00:04]B"} as Song;
const player = {current:song,variant:"voz",prayerBackground:null as Song|null,isPlaying:true,pause:vi.fn(),toggle:vi.fn(),seek:vi.fn(),playQueue:vi.fn()};
const progress = {currentTime:2};
vi.mock("@/lib/player",()=>({usePlayer:()=>player,useProgress:()=>progress}));
beforeEach(()=>{
  localStorage.clear();
  player.current=song;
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
