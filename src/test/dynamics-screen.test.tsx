// @vitest-environment jsdom
import {it,expect,vi,afterEach} from "vitest";
import {cleanup,render,screen,fireEvent} from "@testing-library/react";
import {Route} from "@/routes/_authenticated/dinamicas";
import {fresh} from "@/lib/studio";
import type {ComponentType} from "react";
const state=vi.hoisted(()=>({all:[] as unknown[]}));
vi.mock("@/components/studio-store",()=>({useStudio:()=>state}));
vi.mock("@/components/studio-ui",()=>({Studio:()=>null}));
vi.mock("@/components/ai-games",()=>({AiGames:()=>null}));
vi.mock("@/components/dynamic-support",()=>({Support:()=>null,RelatedCards:()=>null,Timer:()=>null,Tools:()=>null}));
vi.mock("@tanstack/react-router",async importOriginal=>({
 ...await importOriginal<typeof import("@tanstack/react-router")>(),
 createFileRoute:()=> (options:unknown)=>({options,useRouteContext:()=>({userEmail:"teste"})}),
 useLocation:()=>false,Link:()=>null
}));
afterEach(cleanup);
const Page=Route.options.component as ComponentType;
it("abre categorias sem itens no Estúdio",()=>{
 state.all=[];
 render(<Page/>);
 expect(screen.getByText("Explore as categorias")).toBeTruthy();
 expect(screen.queryByText(/Brincadeiras do Estúdio/)).toBeNull();
});
it("abre a seleção pessoal com a contagem da lista visível",()=>{
 state.all=[{...fresh(),title:"Dinâmica particular"}];
 render(<Page/>);
 fireEvent.click(screen.getByText(/Brincadeiras do Estúdio · 1/));
 expect(screen.getByText(/Dinâmica particular/,{selector:"summary"})).toBeTruthy();
});
