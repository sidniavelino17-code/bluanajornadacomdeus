// @vitest-environment jsdom
import {afterEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {Approvals,CoordinatorHome,ManageCoordinators} from "@/components/coordinator";
const state=vi.hoisted(()=>({id:"00000000-0000-4000-8000-000000000002",enabled:false,rows:null as unknown,request:vi.fn()}));
vi.mock("@/components/studio-store",()=>({useStudio:()=>({accountId:state.id})}));
vi.mock("@/lib/coordinator.functions",()=>({coordinatorAccess:state.request}));
vi.mock("@tanstack/react-query",()=>({useQuery:()=>({data:state.rows??{id:state.id,enabled:state.enabled},refetch:vi.fn()})}));
vi.mock("@tanstack/react-router",()=>({Link:({children,to,hash}:{children:string;to:string;hash?:string})=><a href={to+(hash?"#"+hash:"")}>{children}</a>}));
afterEach(()=>{state.rows=null;cleanup();vi.restoreAllMocks()});
it("reúne os três atalhos sem incluir administração e desaparece após revogar",()=>{
 state.enabled=true;
 const view=render(<CoordinatorHome/>);
 fireEvent.click(screen.getByText("Coordenador"));
 expect(screen.getAllByRole("link")).toHaveLength(3);
 expect(screen.getByText("Materiais reserva").getAttribute("href")).toBe("/dinamicas#materiais-reserva");
 expect(screen.queryByText("Administração")).toBeNull();
 state.enabled=false;
 view.rerender(<CoordinatorHome/>);
 expect(screen.queryByText("Coordenador")).toBeNull();
});
it("exige consulta e confirmação e limpa a seleção ao trocar o código",async()=>{
 state.request.mockResolvedValueOnce({id:state.id,enabled:false}).mockResolvedValueOnce({id:state.id,enabled:true});
 const confirm=vi.spyOn(window,"confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
 render(<ManageCoordinators/>);
 const field=screen.getByLabelText("Código da conta");
 fireEvent.change(field,{target:{value:state.id}});
 fireEvent.click(screen.getByText("Consultar acesso"));
 const allow=await screen.findByText("Liberar coordenador");
 fireEvent.click(allow);
 expect(confirm).toHaveBeenCalledOnce();
 expect(state.request).toHaveBeenCalledTimes(1);
 fireEvent.click(allow);
 expect(await screen.findByText("Revogar acesso")).toBeTruthy();
 expect(state.request).toHaveBeenLastCalledWith({data:{action:"grant",id:state.id}});
 fireEvent.change(field,{target:{value:""}});
 expect(screen.queryByText("Revogar acesso")).toBeNull();
});

it("oculta nomeação e histórico do Sub-ADM",async()=>{
 state.request.mockResolvedValueOnce({id:state.id,enabled:false});
 render(<ManageCoordinators delegated/>);
 fireEvent.change(screen.getByLabelText("Código da conta"),{target:{value:state.id}});
 fireEvent.click(screen.getByText("Consultar acesso"));
 expect(await screen.findByText("Liberar coordenador")).toBeTruthy();
 expect(screen.queryByText("Nomear Sub-ADM")).toBeNull();
 expect(screen.queryByText(/Histórico da conta/)).toBeNull();
});

it("aprova pelo nome sem código e sem exibir promoção ao delegado",async()=>{
 state.rows=[{id:state.id,name:"Débora",email:"teste@example.org",role:"Pendente",created:"2026-01-01",history:[]}];
 vi.spyOn(window,"confirm").mockReturnValue(true);
 render(<Approvals admin={false}/>);
 fireEvent.click(screen.getByText(/Central de Aprovações/));
 fireEvent.change(screen.getByLabelText("Buscar conta"),{target:{value:"debora"}});
 expect(screen.queryByText("Nomear Sub-ADM")).toBeNull();
 fireEvent.click(screen.getByText("Liberar coordenador"));
 expect(await screen.findByText(/Decisão registrada/)).toBeTruthy();
 expect(state.request).toHaveBeenLastCalledWith({data:{id:state.id,action:"grant"}});
});
