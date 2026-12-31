import type {Access} from "@/lib/coordinator";
const labels={keep:"Manter como usuário comum",decline:"Recusar solicitação",grant:"Liberar coordenador",revoke:"Revogar acesso",promote:"Nomear Sub-ADM",dismiss:"Remover Sub-ADM e retirar acesso ao painel"};
import {useState,useEffect} from "react";
import {Link} from "@tanstack/react-router";
import {useQuery} from "@tanstack/react-query";
import {approvalList,coordinatorAccess} from "@/lib/coordinator.functions";
import {useStudio} from "./studio-store";

const button="rounded-xl border px-3 py-3 font-semibold text-sm";
export function CoordinatorHome(){
 const {accountId}=useStudio();
 const access=useQuery({queryKey:["studio-access",accountId],queryFn:()=>coordinatorAccess({data:{action:"self"}}),retry:false,refetchInterval:60000,refetchOnWindowFocus:"always"});
 if(access.isError||access.data?.id!==accountId||!access.data?.enabled)return null;
 return <>
  {(access.data.admin||access.data.delegate)?<Approvals key={accountId} admin={!!access.data.admin}/>:<p role="status" className="text-sm text-primary">Acesso de coordenador aprovado.</p>}
 <details className="rounded-2xl border border-primary/40 bg-card p-4">
  <summary className="cursor-pointer font-bold text-primary">{access.data.delegate?"Sub-ADM":"Coordenador"}</summary>
  <nav aria-label="Coordenador" className="mt-3 grid gap-2">
   <Link className={button} to="/dinamicas">Brincadeiras</Link>
   <Link className={button} to="/dinamicas" hash="materiais-reserva">Materiais reserva</Link>
   <Link className={button} to="/assistente">Assistente de reuniões</Link>
  </nav>
  {access.data.delegate&&<ManageCoordinators key={accountId} delegated/>}
 </details></>
}
export function AccountCode(){
 const {accountId}=useStudio();
 const [note,set]=useState("");
 return <section className="space-y-2 rounded-xl border p-3">
  <h3 className="font-bold">Meu código de conta</h3>
  <p className="text-sm">Envie ao administrador para solicitar o painel de Coordenador.</p>
  <code className="block select-all break-all">{accountId}</code>
  <button className={button} onClick={async()=>{try{await navigator.clipboard.writeText(accountId);set("Copiado.")}catch{set("Selecione o código acima para copiar.")}}}>Copiar código</button>
  <span role="status">{note}</span>
 </section>
}
export function ManageCoordinators({delegated=false}:{delegated?:boolean}){
 const [id,input]=useState("");
 const [record,show]=useState<Access|null>(null);
 const [busy,wait]=useState(false);
 const [message,report]=useState("");
 useEffect(()=>{show(null);report("")},[id]);
 async function run(action:"check"|keyof typeof labels){
  if(busy)return;
  const target=id.trim().toLowerCase();
  if(action!=="check"&&(!record||record.id!==target||!window.confirm(labels[action]+" para a conta "+target+"?")))return;
  wait(true);report("");
  try{
   const next=await coordinatorAccess({data:{id:target,action}});
   show(next);
   if(action!=="check")window.dispatchEvent(new Event("studio-refresh"));
   report(next.delegate?"Sub-ADM ativo. Pode liberar e revogar coordenadores.":next.enabled?"Painel liberado até a revogação.":"Conta sem acesso ao painel.");
  }catch{show(null);report("Não foi possível confirmar o acesso. Confira o código, a conexão e sua permissão.")}
  finally{wait(false)}
 }
 return <section className="space-y-3 rounded-xl border p-3">
  {!delegated&&<Approvals admin/>}
  <h3 className="font-bold">Consultar por código</h3>
  <p className="text-sm">Consulte cada conta pelo código do Estúdio em Segurança. O painel reúne brincadeiras, materiais reserva e assistente. A administração continua exclusiva do ADM.</p>
  <label className="block">Código da conta<input autoComplete="off" className="block w-full rounded-lg border bg-background p-2" value={id} disabled={busy} onChange={e=>input(e.target.value)}/></label>
  <button className={button} disabled={busy||!id.trim()} onClick={()=>run("check")}>Consultar acesso</button>
  <p role="status">{busy?"Consultando…":message}</p>
  {record&&record.id===id.trim().toLowerCase()&&<div className="grid gap-2">
   {!record.delegate&&<button disabled={busy} className={button} onClick={()=>run(record.enabled?"revoke":"grant")}>{record.enabled?labels.revoke:labels.grant}</button>}
   {!delegated&&<>
    <button disabled={busy} className={button} onClick={()=>run(record.delegate?"dismiss":"promote")}>{record.delegate?labels.dismiss:labels.promote}</button>
    <details><summary>Histórico da conta · últimas 10 alterações</summary>
     {!record.history?.length&&<p>Sem alterações registradas.</p>}
     {record.history?.map((item,i)=><div key={i} className="border-t py-2 text-sm">
      <b>{labels[item.action]}</b> · {new Date(item.at).toLocaleString("pt-BR")}
      <div className="break-all">Por {item.by}</div>
     </div>)}
    </details>
   </>}
  </div>}
 </section>
}

export function Approvals({admin}:{admin:boolean}){
 const {accountId}=useStudio();
 const [query,search]=useState("");
 const [all,toggle]=useState(false);
 const [limit,more]=useState(10);
 const [busy,setBusy]=useState(false);
 const [note,report]=useState("");
 const list=useQuery({queryKey:["approval-list",accountId,admin],queryFn:()=>approvalList(),retry:false,
  gcTime:0,staleTime:15000,refetchInterval:60000,refetchOnWindowFocus:"always"});
 const refresh=list.refetch;
 useEffect(()=>{
  const update=()=>void refresh();
  window.addEventListener("studio-refresh",update);
  return ()=>window.removeEventListener("studio-refresh",update);
 },[refresh]);
 const rows=Array.isArray(list.data)&&!list.isError?list.data:[];
 const pending=rows.filter(r=>r.role==="Pendente");
 const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const matches=(all?rows:pending).filter(r=>normalize([r.name,r.email,r.id].join(" ")).includes(normalize(query.trim())));
 async function decide(action:keyof typeof labels,id:string,who:string){
  if(busy||!window.confirm(labels[action]+" para "+who+"?"))return;
  setBusy(true);
  try{
   await coordinatorAccess({data:{action,id}});
   report("Decisão registrada para "+who+".");
  }catch{report("Não foi possível confirmar a alteração. Confira a situação da conta.")}
  finally{await refresh();setBusy(false)}
 }
 return <details className="min-w-0 rounded-2xl border border-primary/40 bg-card p-3">
  <summary className="cursor-pointer font-bold text-primary">Central de Aprovações <span aria-live="polite">{list.isError?"· indisponível":list.isPending?"…":"· "+pending.length+" pendentes"}</span></summary>
  <div className="mt-3 grid min-w-0 gap-3 text-sm">
   <p>Recusar mantém a conta comum ativa. Apenas o acesso ao painel fica bloqueado.</p>
   <div className="flex flex-wrap gap-2">
    {[false,true].map(v=><button key={String(v)} className={button+(all===v?" bg-primary text-primary-foreground":"")} aria-pressed={all===v} onClick={()=>{toggle(v);more(10)}}>{v?"Todas as contas":"Pendentes"}</button>)}
    <button className={button} disabled={busy||list.isFetching} onClick={()=>void refresh()}>Atualizar</button>
   </div>
   <input className="w-full min-w-0 rounded-lg border bg-background p-3" aria-label="Buscar conta" placeholder="Nome, e-mail ou código" value={query} onChange={e=>{search(e.target.value);more(10)}}/>
   <p role="status">{busy?"Salvando…":note}</p>
   {list.isError?<p>Não foi possível carregar. Toque em Atualizar ou consulte pelo código.</p>:list.isPending?<p>Carregando…</p>:!matches.length&&<p>{query||all?"Nenhuma conta encontrada.":"Nenhum cadastro pendente."}</p>}
   {matches.slice(0,limit).map(r=>{
    const actions:(keyof typeof labels)[]=r.locked?[]:r.role==="Sub-ADM"?admin?["dismiss"]:[]:[
     r.role==="Coordenador"?"revoke":"grant",...(admin?["promote" as const]:[]),
     ...(r.role==="Pendente"?["keep" as const,"decline" as const]:[])];
    return <article key={r.id} className="min-w-0 space-y-2 rounded-xl border p-3 [overflow-wrap:anywhere]">
     <strong>{r.name||"Sem nome"} · {r.role}</strong>
     <p>{r.email||r.id}</p>
     <p>Cadastro em {new Date(r.created).toLocaleString("pt-BR")}</p>
     <div className="grid gap-2">{actions.map(a=><button className={button+(a==="grant"?" bg-primary text-primary-foreground":"")} key={a} disabled={busy} onClick={()=>decide(a,r.id,r.email||r.id)}>{labels[a]}</button>)}</div>
     {admin&&<details><summary>Histórico da conta</summary>
      {!r.history.length&&<p>Sem alterações registradas.</p>}
      {r.history.map((e,i)=><p key={i} className="mt-2 border-t">{labels[e.action]} · {new Date(e.at).toLocaleString("pt-BR")} · Por {rows.find(x=>x.id===e.by)?.email||e.by}</p>)}
     </details>}
    </article>
   })}
   {matches.length>limit&&<button className={button} onClick={()=>more(limit+10)}>Mostrar mais</button>}
  </div>
 </details>
}
