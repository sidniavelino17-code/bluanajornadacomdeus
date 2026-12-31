import {act,cleanup,render,screen} from "@testing-library/react";
import {afterEach,it,expect,vi} from "vitest";
import {Catalog} from "@/components/catalog";
import {syncCatalog,importDirectAudio,syncStudio} from "@/lib/telegram.functions";
vi.mock("@/lib/telegram.functions",()=>({syncCatalog:vi.fn(),importDirectAudio:vi.fn(),syncStudio:vi.fn()}));
afterEach(()=>{cleanup();vi.useRealTimers();localStorage.clear();vi.resetAllMocks();});
const item={link:"https://t.me/cancoesIURD/9851",title:"Paz"};
it("busca ao abrir e voltar do Telegram sem repetir links",async()=>{
  vi.useFakeTimers();
  const mock=vi.mocked(syncCatalog);
  mock.mockResolvedValue({page:{items:[item],offset:8},more:false});
  render(<Catalog user="teste" titles={[]}/>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
  expect(screen.getByText("Paz")).toBeTruthy();
  window.dispatchEvent(new Event("focus"));
  document.dispatchEvent(new Event("visibilitychange"));
  await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
  expect(mock).toHaveBeenCalledTimes(2);
  expect(mock).toHaveBeenLastCalledWith({data:{offset:8,liveOffset:0}});
  expect(JSON.parse(localStorage.getItem("bluana:catalogo:teste")!)).toEqual([item]);
});
it("respeita a opção manual",async()=>{
  vi.useFakeTimers();
  localStorage.setItem("bluana:catalogo:teste:auto","off");
  render(<Catalog user="teste" titles={[]}/>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(46000);});
  expect(syncCatalog).not.toHaveBeenCalled();
});

it("cadastra arquivos diretos ao abrir a biblioteca e encerra ao esvaziar a fila",async()=>{
 vi.useFakeTimers();
 vi.mocked(syncCatalog).mockResolvedValue({live:true,pendingAudio:true,page:{items:[],offset:0},more:false});
 vi.mocked(importDirectAudio).mockResolvedValueOnce({title:"Teste"}).mockResolvedValue({title:""});
 const registered=vi.fn();
 render(<Catalog user="teste" titles={[]} onRegistered={registered}/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(registered).toHaveBeenCalledTimes(1);
 expect(importDirectAudio).toHaveBeenCalledTimes(2);
});

it("sincroniza pelo menu sem abrir o painel de ajustes",async()=>{
 localStorage.setItem("bluana:catalogo:teste:auto","off");
 vi.mocked(syncCatalog).mockResolvedValue({page:{items:[item],offset:8},more:false});
 render(<Catalog user="teste" titles={[]}/>);
 await act(async()=>{window.dispatchEvent(new Event("bluana-sync-now"));});
 expect(syncCatalog).toHaveBeenCalledTimes(1);
 expect(document.getElementById("library-catalog")?.hasAttribute("open")).toBe(false);
 expect(screen.getByText("Paz")).toBeTruthy();
});

it("atualiza o roteiro confirmado sem depender de novos áudios",async()=>{
 vi.useFakeTimers();
 vi.mocked(syncCatalog).mockResolvedValue({live:true,page:{items:[],offset:0},more:false});
 vi.mocked(syncStudio).mockResolvedValue({applied:true,count:2,edited:""});
 const changed=vi.fn();
 render(<Catalog user="teste" titles={[]} onPlan={changed}/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(changed).toHaveBeenCalledTimes(1);
});

it("atualiza músicas ao salvar uma correção do bot",async()=>{
 vi.useFakeTimers();
 vi.mocked(syncCatalog).mockResolvedValue({live:true,page:{items:[],offset:0},more:false});
 vi.mocked(syncStudio).mockResolvedValue({applied:false,count:0,edited:"saved"});
 const updated=vi.fn(),plan=vi.fn();
 render(<Catalog user="teste" titles={[]} onPlan={plan} onRegistered={updated}/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(updated).toHaveBeenCalledTimes(1);
 expect(plan).not.toHaveBeenCalled();
});

it.each([true,false])("mostra a falha com catálogo fechado e respeita cadastro confirmado %s",async registered=>{
 vi.useFakeTimers();
 vi.mocked(syncCatalog).mockResolvedValue({live:true,pendingAudio:true,page:{items:[],offset:0},more:false});
 vi.mocked(importDirectAudio).mockResolvedValue({title:"",issue:"Falha específica da fila",registered});
 const updated=vi.fn();
 render(<Catalog user="teste" titles={[]} onRegistered={updated}/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(screen.getByText("Falha específica da fila").closest("details")).toBeNull();
 expect(updated).toHaveBeenCalledTimes(registered?1:0);
 expect(importDirectAudio).toHaveBeenCalledTimes(1);
});
