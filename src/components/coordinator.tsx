import type {Access} from "@/lib/coordinator";
const labels={grant:"Liberar coordenador",revoke:"Revogar acesso",promote:"Nomear Sub-ADM",dismiss:"Remover Sub-ADM e retirar acesso ao painel"};
import {useState,useEffect} from "react";
import {Link} from "@tanstack/react-router";
import {useQuery} from "@tanstack/react-query";
import {coordinatorAccess} from "@/lib/coordinator.functions";
import {useStudio} from "./studio-store";

const button="rounded-xl border px-3 py-3 font-semibold text-sm";
export function CoordinatorHome(){
 const {accountId}=useStudio();
 const access=useQuery({queryKey:["studio-access",accountId],queryFn:()=>coordinatorAccess({data:{action:"self"}}),retry:false,refetchInterval:60000,refetchOnWindowFocus:"always"});
 if(access.isError||access.data?.id!==accountId||!access.data?.enabled)return null;
 return <details className="rounded-2xl border border-primary/40 bg-card p-4">
  <summary className="cursor-pointer font-bold text-primary">{access.data.delegate?"Sub-ADM":"Coordenador"}</summary>
  <nav aria-label="Coordenador" className="mt-3 grid gap-2">
   <Link className={button} to="/dinamicas">Brincadeiras</Link>
   <Link className={button} to="/dinamicas" hash="materiais-reserva">Materiais reserva</Link>
   <Link className={button} to="/assistente">Assistente de reuniões</Link>
  </nav>
  {access.data.delegate&&<ManageCoordinators key={accountId} delegated/>}
 </details>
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
   report(next.delegate?"Sub-ADM ativo. Pode liberar e revogar coordenadores.":next.enabled?"Painel liberado até a revogação.":"Conta sem acesso ao painel.");
  }catch{show(null);report("Não foi possível confirmar o acesso. Confira o código, a conexão e sua permissão.")}
  finally{wait(false)}
 }
 return <section className="space-y-3 rounded-xl border p-3">
  <h3 className="font-bold">Coordenadores</h3>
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
