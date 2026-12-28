import {useState,useEffect} from "react";
import {Palette,ArrowUp,ArrowDown} from "lucide-react";
import {Dialog,DialogContent,DialogTitle,DialogDescription} from "@/components/ui/dialog";

const layouts=["BluAna original","Painel","Galeria","Lista rápida","Mosaico","Ilha","Agenda compacta","Vitrine","Estúdio","Leitura","Atalhos","Palco","Central"];
const premiumFamilies=["Relevo 3D","Vidro","Minimalista","Neon","Executivo"];
const premiumShapes=["Suave","Redondo","Retangular","Cápsula","Clássico"];
const premiumColumns=[2,3,4,1];
const premiumLayouts=Array.from({length:100},(_,i)=>({
  name:premiumFamilies[Math.floor(i/20)]+" · "+premiumShapes[Math.floor(i/4)%5]+" · "+premiumColumns[i%4]+" col.",
  finish:Math.floor(i/20),shape:Math.floor(i/4)%5,columns:premiumColumns[i%4],
}));
export const SIGNATURE_ID=layouts.length+premiumLayouts.length;
const colors=["Padrão","Azul céu","Turquesa","Lilás","Dourado"];
const tones=["","#77caff","#57e2d1","#c5acff","#ffcf72"];
const navs=["Rodapé","Flutuante","Topo","Faixa rolável"];
const grids=["Original","Lista","Duas colunas","Destaque"];
const corners=["Padrão","Retos","Suaves","Redondos"];
const density=["Padrão","Compacto","Espaçoso"];
const sizes=["Padrão","Maior","Extra grande"];
export function preset(id:number):{id:number;nav:number;grid:number;color:number;radius:number;space:number;size:number;mascot:boolean;motion:boolean;order:number[]}{
  const k=Math.max(0,id-1);
  if(id===SIGNATURE_ID)return {...preset(0),id,space:1};
  if(id>=layouts.length)return {...preset(0),id};
  return {id,nav:Math.floor(k/3),grid:id?k%3+1:0,color:id?[1,2,3,1,4,2,3,1,4,2,1,3][k]:0,
    radius:id?k%3+1:0,space:id?(k%3===0?1:2):0,size:0,mascot:true,motion:true,order:[0,1,2,3,4,5]};
}
type Look=ReturnType<typeof preset>;
export function parseLook(raw:string|null){
  try{
    const v=JSON.parse(raw||"null");
    if(v&&Number.isInteger(v.id)&&(layouts[v.id]||premiumLayouts[v.id-layouts.length]||v.id===SIGNATURE_ID)&&Array.isArray(v.order)&&v.order.slice().sort().join()==="0,1,2,3,4,5"&&v.order.every(Number.isInteger)
      &&Object.entries({nav:navs,grid:grids,color:colors,radius:corners,space:density,size:sizes}).every(([k,items])=>Number.isInteger(v[k])&&v[k]>=0&&v[k]<items.length)&&typeof v.mascot==="boolean"&&typeof v.motion==="boolean")return v as Look;
  }catch{return preset(0)}
  return preset(0);
}
function read(key:string){
  try{return parseLook(localStorage.getItem(key));}catch{return preset(0);}
}
export function useLook(user:string){
  const key="bluana:visual:1:"+user;
  const [look,set]=useState(()=>read(key));
  useEffect(()=>{set(read(key))},[key]);
  useEffect(()=>{
    const root=document.documentElement;
    const active=look.id||look.grid||look.nav||look.color||look.radius||look.space||look.size||!look.motion;
    if(!active)return;
    root.dataset.blu="on";
    if(look.id===SIGNATURE_ID)root.dataset.blusignature="on";
    const premium=premiumLayouts[look.id-layouts.length];
    if(premium){root.dataset.blupremium=String(premium.finish);root.dataset.blushape=String(premium.shape);root.dataset.blucols=String(premium.columns);}
    for(const k of ["grid","nav","radius","space","size","motion","id"] as const)root.dataset["blu"+k]=String(look[k]);
    if(tones[look.color]){
      root.style.setProperty("--primary",tones[look.color]);
      root.style.setProperty("--primary-foreground","#061229");
      root.style.setProperty("--ring",tones[look.color]);
    }
    return ()=>{
      for(const k of ["","grid","nav","radius","space","size","motion","id","premium","shape","cols","signature"])delete root.dataset["blu"+k];
      for(const v of ["--primary","--primary-foreground","--ring"])root.style.removeProperty(v);
    };
  },[look]);
  function save(v:Look){
    try{localStorage.setItem(key,JSON.stringify(v));set(v);return true}catch{return false}
  }
  return {look,save};
}

export function Appearance({look,save,labels}:ReturnType<typeof useLook>&{labels:string[]}){
  const [open,toggle]=useState(false);
  const [v,set]=useState(look);
  const [err,error]=useState(false);
  const [family,setFamily]=useState(0);
  function move(i:number,j:number){
    const order=v.order.slice();
    [order[i],order[j]]=[order[j],order[i]];
    set({...v,order});
  }
  function field(key:"nav"|"grid"|"color"|"radius"|"space"|"size",name:string,items:string[]){
    return <label className="grid gap-1 text-xs">{name}
      <select className="min-w-0 w-full rounded-lg border bg-card p-2 text-sm" value={v[key]} onChange={e=>set({...v,[key]:+e.target.value})}>
        {items.map((x,i)=><option key={x} value={i}>{x}</option>)}
      </select>
    </label>
  }
  return <>
    <button type="button" aria-label="Personalizar visual" title="Personalizar visual" className="grid size-10 shrink-0 place-items-center rounded-full border bg-card text-primary" onClick={()=>{set(look);error(false);toggle(true)}}><Palette size={19}/></button>
    <Dialog open={open} onOpenChange={toggle}>
      <DialogContent className="flex max-h-[90dvh] w-[95vw] flex-col gap-3 overflow-hidden rounded-2xl p-4">
        <DialogTitle>Personalizar visual</DialogTitle>
        <DialogDescription>Escolha um layout e ajuste os detalhes. Salvo neste navegador para sua conta.</DialogDescription>
        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-1">
          <button type="button" aria-pressed={v.id===SIGNATURE_ID} onClick={()=>set({...preset(SIGNATURE_ID),order:v.order,motion:v.motion,mascot:v.mascot,size:v.size})} className="w-full rounded-2xl border border-sky-500/40 bg-[#0b1c36] p-4 text-left aria-pressed:ring-2 aria-pressed:ring-primary">
            <span className="block text-xs font-semibold uppercase tracking-widest text-sky-300">Layout exclusivo</span>
            <span className="mt-1 block text-xl font-bold text-white">BluAna Signature</span>
            <span className="mt-1 block text-xs text-slate-300">Nova central, atalhos em relevo e identidade azul-marinho.</span>
            <span aria-hidden="true" className="mt-3 grid grid-cols-2 gap-2">{Array.from({length:6},(_,i)=><span key={i} className="h-8 rounded-xl border border-slate-600 bg-[#142946] shadow-[0_3px_0_#344963]"/>)}</span>
          </button>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {layouts.map((label,i)=>{
              const p=i===v.id?v:preset(i);
              const accent=tones[p.color]||"#489bff";
              return <button key={label} aria-pressed={i===v.id} className="rounded-xl border p-2 text-xs aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary" onClick={()=>set({...preset(i),order:v.order,mascot:v.mascot,motion:v.motion,size:v.size})}>
                <div aria-hidden className="mb-2 flex h-24 flex-col gap-1 rounded-lg bg-[#061229] p-2">
                  <div className="h-1 w-1/3 rounded" style={{background:accent}}/>
                  <div className="grid flex-1 gap-1" style={{gridTemplateColumns:p.grid===1?"1fr":p.grid===0?"repeat(3,1fr)":"1fr 1fr"}}>
                    {Array.from({length:p.grid===1?3:p.grid===3?5:p.grid===0?6:4},(_,j)=><span key={j} style={{gridColumn:p.grid===3&&!j?"1/-1":undefined,background:j?"#203751":accent,borderRadius:[4,0,3,8][p.radius]}}/>)}
                  </div>
                  <div className="flex justify-around p-1" style={{background:"#183052",order:p.nav===2?-1:1,marginInline:p.nav===1?10:0,borderRadius:p.nav===1?12:2}}>
                    {v.order.map(j=><span key={j} style={{background:j?"#8ca0ba":accent,width:p.nav===3?12:5,height:4,borderRadius:3}}/>)}
                  </div>
                </div>{label}
              </button>
            })}
          </div>
          <h3 className="font-semibold">Layouts Premium · 100 modelos</h3>
          <label className="grid gap-1 text-sm">Coleção
            <select className="w-full rounded-lg border bg-card p-3" value={family} onChange={e=>setFamily(+e.target.value)}>
              {premiumFamilies.map((name,i)=><option key={name} value={i}>{name} (20)</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {premiumLayouts.slice(family*20,family*20+20).map((p,j)=>{
              const id=layouts.length+family*20+j;
              return <button type="button" key={id} aria-pressed={v.id===id} className="min-w-0 rounded-xl border p-2 text-xs aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary" onClick={()=>set({...preset(id),order:v.order,mascot:v.mascot,motion:v.motion,size:v.size})}>
                <div className="blu-premium-preview grid gap-1 rounded-lg bg-background p-2" data-finish={p.finish} data-shape={p.shape} style={{gridTemplateColumns:"repeat("+p.columns+",minmax(0,1fr))"}} aria-hidden="true">
                  {Array.from({length:8},(_,n)=><span key={n} className="blu-premium-sample h-5 border bg-card"/>)}
                </div><span className="block break-words pt-2">{p.name}</span>
              </button>;
            })}
          </div>
          <h3 className="font-semibold">Meu estilo</h3>
          <div className="grid grid-cols-2 gap-3">
            {field("nav","Abas no celular",navs)}{field("grid","Cartões",grids)}
            {field("color","Destaques",colors)}{field("radius","Cantos",corners)}
            {field("space","Espaçamento",density)}{field("size","Texto",sizes)}
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label><input type="checkbox" checked={v.mascot} onChange={()=>set({...v,mascot:!v.mascot})}/> Mascote</label>
            <label><input type="checkbox" checked={!v.motion} onChange={()=>set({...v,motion:!v.motion})}/> Reduzir movimentos</label>
          </div>
          <h3 className="font-semibold">Ordem das abas</h3>
          <p className="text-sm text-muted-foreground">A ordem padrão usa Início, Música, Criar, Reunião e Mais no celular. Mova uma aba abaixo para usar a barra personalizada.</p>
          <button type="button" className="rounded-xl border p-3 text-sm" disabled={v.order.join()==="0,1,2,3,4,5"}
            onClick={()=>set({...v,order:[0,1,2,3,4,5]})}>Voltar à barra de cinco botões</button>
          {v.order.map((n,i)=><div key={n} className="flex items-center gap-2 border-b text-sm">
            <span className="flex-1">{i+1}. {labels[n]}</span>
            <button disabled={!i} aria-label={"Subir "+labels[n]} className="p-2 disabled:opacity-25" onClick={()=>move(i,i-1)}><ArrowUp size={18}/></button>
            <button disabled={i===5} aria-label={"Descer "+labels[n]} className="p-2 disabled:opacity-25" onClick={()=>move(i,i+1)}><ArrowDown size={18}/></button>
          </div>)}
        </div>
        {err&&<p role="alert">Não foi possível salvar. Confira o armazenamento do navegador.</p>}
        <div className="flex gap-2 text-sm">
          <button className="rounded-xl border p-3" onClick={()=>set(preset(0))}>Restaurar padrão</button>
          <button className="flex-1 rounded-xl bg-primary p-3 font-bold text-primary-foreground" onClick={()=>save(v)?toggle(false):error(true)}>Aplicar</button>
        </div>
      </DialogContent>
    </Dialog>
  </>
}
