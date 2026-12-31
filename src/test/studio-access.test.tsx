// @vitest-environment jsdom
import {it,expect,vi,afterEach} from "vitest";
import {render,fireEvent,screen,cleanup} from "@testing-library/react";
import {empty,fresh} from "@/lib/studio";
import {mayPublish} from "@/lib/studio-policy";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
vi.mock("@/lib/coordinator.functions",()=>({approvalList:async()=>[],coordinatorAccess:vi.fn()}));
import {Studio} from "@/components/studio-ui";

const state=vi.hoisted(()=>({value:{} as Record<string,unknown>}));
vi.mock("@/components/studio-store",()=>({useStudio:()=>state.value}));
vi.mock("@/lib/studio.functions",()=>({catalogRequest:vi.fn()}));
vi.mock("@/components/blue-designer",()=>({Designer:()=>null}));
vi.mock("@tanstack/react-router",()=>({Link:({children}:{children:string})=><span>{children}</span>}));
afterEach(cleanup);
function openStudio(metadata:unknown){
 const a=empty();
 a.items.push({...fresh(),title:"Atividade local"});
 state.value={a,all:a.items,ready:true,offline:!metadata,official:metadata?{admin:mayPublish(metadata),items:[],revision:"1"}:null};
 const client=new QueryClient();
 const view=render(<Studio/>,{wrapper:({children})=><QueryClientProvider client={client}>{children}</QueryClientProvider>});
 fireEvent.click(screen.getByRole("button",{name:"Estúdio BluAna"}));
 return view;
}
it.each([null,{}, {coordinator:true}, {studio_admin:"true"}])("mantém o acervo pessoal sem acesso administrativo %j",async metadata=>{
 openStudio(metadata);
 expect(await screen.findByText("Atividade local",{selector:"summary",exact:false})).toBeTruthy();
 expect(screen.queryByRole("button",{name:"Administração"})).toBeNull();
 for(const name of ["Criar","Importar","Personalizar","Pacotes","Segurança","Acervo"]){
  const button=screen.getByRole("button",{name,exact:true});
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
 }
});
it("retira a publicação ao perder a autorização",async()=>{
 const view=openStudio({studio_admin:true});
 fireEvent.click(await screen.findByRole("button",{name:"Administração"}));
 expect(screen.getByRole("button",{name:"Publicar Atividade local"})).toBeTruthy();
 state.value.official={admin:false,items:[],revision:"2"};
 view.rerender(<Studio/>);
 expect(screen.queryByRole("button",{name:"Administração"})).toBeNull();
 expect(screen.queryByRole("button",{name:"Publicar Atividade local"})).toBeNull();
 expect(screen.getByRole("button",{name:"Acervo"}).getAttribute("aria-pressed")).toBe("true");
});
it("monta a prévia só durante a leitura",async()=>{
 openStudio({});
 const summary=await screen.findByText("Atividade local",{selector:"summary",exact:false});
 const entry=summary.closest("details")!;
 expect(entry.querySelector("article")).toBeNull();
 entry.open=true;
 fireEvent(entry,new Event("toggle"));
 expect(entry.querySelector("article")).toBeTruthy();
 entry.open=false;
 fireEvent(entry,new Event("toggle"));
 expect(entry.querySelector("article")).toBeNull();
});
