// @vitest-environment jsdom
import React from "react";
import {afterEach, beforeEach, test, expect, vi} from "vitest";
import {cleanup, render, fireEvent, screen} from "@testing-library/react";
import {Director,useMeeting} from "./director";
vi.mock("@/components/dynamic-player",()=>({DynamicPlayer:()=>null}));
vi.mock("@/components/dynamic-support",()=>({Timer:()=>null,Tools:()=>null}));
vi.mock("@/lib/dynamic-audio",()=>({moods:["Calmo"]}));
const games=[{key:"express:teste",category:"Teste",title:"Minha dinâmica",goal:"Cooperar",steps:["Formar uma roda"],time:"2 min",people:"2",materials:"Nenhum",tip:"Escute"}];
const kit=()=>({kit:"Apoio",prep:"Leia",items:["Quanto é 1+1? → Dois"]});
const finish=vi.fn();
function App(){
  const meeting=useMeeting("local");
  return <Director user="local" games={games} getKit={kit} meeting={meeting} finish={finish}/>;
}
beforeEach(()=>{
  localStorage.clear();
  Object.getPrototypeOf(document.createElement("dialog")).showModal=function(){this.setAttribute("open","")};
  render(<App/>);
});
afterEach(cleanup);
test("sorteio, resposta oculta, favoritos e persistência",()=>{
  fireEvent.click(screen.getByText("Materiais"));
  fireEvent.click(screen.getByText(/Sortear · 1 livres/));
  expect(screen.queryByText("Dois")).toBeNull();
  fireEvent.click(screen.getByText("Ver resposta"));
  expect(screen.getByText("Dois")).toBeTruthy();
  fireEvent.click(screen.getAllByLabelText("Favoritar")[0]);
  expect(screen.getByText("Recomeçar seleção")).toBeTruthy();
  cleanup();render(<App/>);
  fireEvent.click(screen.getByText("Favoritos"));
  expect(screen.getByText(/Quanto é/)).toBeTruthy();
  expect(screen.getByText("Recomeçar seleção")).toBeTruthy();
});
test("improviso permite retornar à etapa planejada",()=>{
  fireEvent.click(screen.getByText("Roteiro"));
  fireEvent.change(screen.getByLabelText("Nome da etapa"),{target:{value:"Abertura"}});
  fireEvent.click(screen.getByText("Adicionar etapa"));
  fireEvent.click(screen.getByText("Começar do início"));
  fireEvent.click(screen.getAllByText("Improvisar agora").at(-1)!);
  expect(screen.getByText("Formar uma roda")).toBeTruthy();
  fireEvent.click(screen.getByText("Voltar ao roteiro"));
  expect(screen.getByText("Abertura")).toBeTruthy();
});
