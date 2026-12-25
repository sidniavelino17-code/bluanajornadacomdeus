import {useState,useEffect,useRef} from "react";
import {Dialog,DialogContent,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {familySize,pageTotal,pageOf,pageName,originalCount,familyCount,styleCount,patternCount,lineCount,patternName,lineName,variationName,familyOf,familyStyles,lettering,frames,finishes,layouts,totalDesigns,designAt,designNumber,families,draw,invitation,palettes,styles,sizes,printFile,type Art} from "@/lib/blue-art";
import {useStudio} from "./studio-store";
import {fresh,put} from "@/lib/studio";

const btn="min-w-0 max-w-full whitespace-normal [overflow-wrap:anywhere] rounded-xl border bg-secondary px-3 py-2 text-sm font-bold";
const box="mt-1 block w-full min-w-0 rounded-lg border bg-background p-2 text-base";
export function Designer({theme="",label="Designer",initial=false}:{theme?:string;label?:string;initial?:boolean}){
 const [open,toggle]=useState(initial);
 return <><button type="button" className={btn} onClick={()=>toggle(true)}>{label}</button>
 <Dialog open={open} onOpenChange={toggle}>
 <DialogContent className="flex max-h-[94dvh] w-[96vw] flex-col gap-2 overflow-hidden rounded-2xl p-3 sm:max-w-3xl">
 <DialogTitle>BluAna Designer</DialogTitle>
 <DialogDescription>{familyCount.toLocaleString("pt-BR")} famílias · {styleCount.toLocaleString("pt-BR")} estilos · {palettes.length} paletas · {layouts.length} layouts · {finishes.length} fundos · {frames.length} molduras · {lettering.length} títulos</DialogDescription>
 <Editor theme={theme}/>
 </DialogContent></Dialog></>
}
function Sample({art,id}:{art:Art;id:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const ctx=ref.current?.getContext("2d");
  if(ctx)draw(ctx,{...art,style:id},undefined,undefined,180);
 },[art,id]);
 return <canvas ref={ref} aria-hidden="true" className="mx-auto mb-1 h-24 w-full rounded-lg object-contain"/>
}
function Gallery({family,page,art,pick}:{family:number;page:number;art:Art;pick:(id:number)=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const buttons=Array.from(ref.current?.querySelectorAll("button")??[]);
  const seen=new Set<string>();
  buttons.sort((x,y)=>Number(y.getAttribute("aria-pressed")==="true")-Number(x.getAttribute("aria-pressed")==="true"));
  for(const button of buttons){
   const canvas=button.querySelector("canvas");
   if(!canvas)continue;
   const image=canvas.toDataURL("image/png");
   button.hidden=seen.has(image);
   seen.add(image);
  }
 },[art,family,page]);
 return <div ref={ref} className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
 {familyStyles(family,page).map(id=><button key={id} type="button" aria-pressed={art.style===id} onClick={()=>pick(id)} className="rounded-xl border p-1 text-xs aria-pressed:border-primary aria-pressed:bg-primary/15">
 <Sample art={art} id={id}/>{styles[id%styles.length]?.split(" · ").pop()}
 </button>)}
 </div>
}
function Editor({theme}:{theme:string}){
 const {ready,save,status}=useStudio();
 const [page,setPage]=useState(0);
 const [code,enter]=useState("");
 function choose(number:bigint){
   if(number<1n||number>totalDesigns){tell("Escolha um número de 1 a "+totalDesigns+".");return}
   const next=designAt(number);
   browse(familyOf(next.style));setPage(pageOf(next.style));
   change(next);enter("");
 }
 const [gallery,expand]=useState(false);
 const [search,filter]=useState("");
 const clean=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
 const [family,browse]=useState(0);
 const variation=Math.floor(family/families.length);
 const themeId=family%families.length;
 const pattern=variation%patternCount,trace=Math.floor(variation/patternCount);
 function view(p:number,l:number){browse(themeId+(p+l*patternCount)*families.length)}
 const [brief,type]=useState(theme);
 const [a,set]=useState(()=>invitation(theme));
 const [photo,bg]=useState<HTMLImageElement>();
 const [logo,brand]=useState<HTMLImageElement>();
 const [message,tell]=useState("");
 const canvas=useRef<HTMLCanvasElement>(null);
 const previous=useRef<Art[]>([]);
 function change(p:Partial<Art>){previous.current=[a,...previous.current].slice(0,60);set({...a,...p});tell("")}
 useEffect(()=>{const id=requestAnimationFrame(()=>{const c=canvas.current?.getContext("2d");if(c)draw(c,a,photo,logo)});return ()=>cancelAnimationFrame(id)},[a,photo,logo]);
 async function image(file:File,mark:boolean){
  const url=URL.createObjectURL(file);
  try{if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error();
   const el=new Image();el.src=url;await el.decode();(mark?brand:bg)(el);tell("");
  }catch{tell("Use uma imagem PNG, JPG ou WebP.")}finally{URL.revokeObjectURL(url)}
 }
 async function output(format:string){
  const c=canvas.current!;
  try{
   const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas indisponível");draw(ctx,a,photo,logo);
   if(format==="Acervo"){
    const x={...fresh("Material"),title:a.title||"Convite",folder:"Designer",body:[a.kicker,a.when,a.where,a.footer].join("\n"),media:[c.toDataURL("image/png")]};
    save(v=>put(v,x));tell("Confira o estado do salvamento abaixo.");return;
   }
   let blob=await new Promise<Blob>((ok,no)=>c.toBlob(v=>v?ok(v):no(),format==="PNG"?"image/png":"image/jpeg",.96));
   if(format==="PDF")blob=printFile(new Uint8Array(await blob.arrayBuffer()),c.width,c.height);
   const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="BluAna."+format.toLowerCase();link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }catch{tell("Não consegui exportar. Tente JPG ou uma foto menor.")}
 }
 function field(k:"title"|"when"|"where"|"kicker"|"footer",label:string){
  return <label className="block">{label}<input className={box} value={a[k]} maxLength={100} onChange={e=>change({[k]:e.target.value})}/></label>
 }
 function range(k:"scale"|"offset"|"shade"|"logoSize"|"logoX"|"logoY"|"cut",label:string,min:number,max:number){
  return <label className="block">{label} · {a[k]}<input className="block w-full" type="range" min={min} max={max} value={a[k]} onChange={e=>change({[k]:+e.target.value})}/></label>
 }
 return <>
 <canvas aria-label="Prévia do convite" className="mx-auto max-h-[29dvh] min-h-0 max-w-full shrink-0 rounded-lg object-contain" ref={canvas}/>
 <div className="flex shrink-0 flex-wrap justify-center gap-1">{["PNG","JPG","PDF","Acervo"].map(v=><button key={v} type="button" className={btn} disabled={v==="Acervo"&&!ready} onClick={()=>void output(v)}>{v}</button>)}</div>
 <p role="status" className="text-center text-xs">{message} {status}</p>
 <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-1 text-sm">
 <div className="flex items-center justify-between gap-2">
  <span className="text-sm font-semibold">Modelo #{designNumber(a).toString()}</span>
  <button type="button" className={btn} onClick={()=>choose(1n+((designNumber(a)+((BigInt(Math.floor(Math.random()*4294967296))*4294967296n+BigInt(Math.floor(Math.random()*4294967296)))% (totalDesigns-1n)))%totalDesigns))}>Sortear modelo</button>
 </div>
 <p className="text-xs text-primary">{families[familyOf(a.style)%families.length]} · {variationName(Math.floor((a.style%originalCount)/styles.length))} · {pageName(pageOf(a.style))}</p>
 <label className="block">Estilo do título
  <select aria-label="Família visual" className={box} value={Math.floor(a.typeface/40)} onChange={e=>change({typeface:+e.target.value*40+a.typeface%40})}>{Array.from({length:100},(_,i)=><option key={i} value={i}>Coleção {i+1}</option>)}</select>
  <select className={box} value={a.typeface} onChange={e=>change({typeface:+e.target.value})}>{lettering.slice(Math.floor(a.typeface/40)*40,(Math.floor(a.typeface/40)+1)*40).map((name,i)=><option key={i} value={Math.floor(a.typeface/40)*40+i}>{name}</option>)}</select>
 </label>
 <label className="block">Moldura
  <select aria-label="Família visual" className={box} value={Math.floor(a.frame/25)} onChange={e=>change({frame:+e.target.value*25+a.frame%25})}>{Array.from({length:100},(_,i)=><option key={i} value={i}>Coleção {i+1}</option>)}</select>
  <select className={box} value={a.frame} onChange={e=>change({frame:+e.target.value})}>{frames.slice(Math.floor(a.frame/25)*25,(Math.floor(a.frame/25)+1)*25).map((name,i)=><option key={i} value={Math.floor(a.frame/25)*25+i}>{name}</option>)}</select>
 </label>
 <label className="block">Efeito de fundo
  <select aria-label="Família visual" className={box} value={Math.floor(a.finish/40)} onChange={e=>change({finish:+e.target.value*40+a.finish%40})}>{Array.from({length:100},(_,i)=><option key={i} value={i}>Coleção {i+1}</option>)}</select>
  <select className={box} value={a.finish} onChange={e=>change({finish:+e.target.value})}>{finishes.slice(Math.floor(a.finish/40)*40,(Math.floor(a.finish/40)+1)*40).map((name,i)=><option key={i} value={Math.floor(a.finish/40)*40+i}>{name}</option>)}</select>
 </label>
 <label className="block">Layout do texto
  <select className={box} value={a.layout} onChange={e=>change({layout:+e.target.value})}>
    {layouts.map((label,i)=><option key={label} value={i}>{label}</option>)}
  </select>
 </label>
 <details className="rounded-xl border p-3" onToggle={e=>expand(e.currentTarget.open)}>
  <summary className="cursor-pointer font-bold text-primary">Galeria · {totalDesigns.toLocaleString("pt-BR")} combinações</summary>
  <div className="mt-2 flex items-center gap-2">
   <input className={box} inputMode="numeric" aria-label="Número do modelo" placeholder="Nº do modelo" value={code} onChange={e=>enter(e.target.value.replace(/\D/g,""))}/>
   <button className={btn} type="button" onClick={()=>choose(BigInt(code||"0"))}>Aplicar</button>
  </div>
  <p className="mt-2 text-xs">O número recupera estilo, efeito do título, layout, moldura, efeito de fundo e paleta padrão. Textos, fotos e logo continuam na arte.</p>
  <p className="mt-2 text-xs">Escolha uma família e toque no modelo. As miniaturas mostram o desenho sem a sua foto ou logo.</p>
  <input className={box} type="search" aria-label="Pesquisar famílias" placeholder="Buscar família, ex. Bíblia ou louvor" value={search} onChange={e=>filter(e.target.value)}/>
  {search.trim()&&<div className="mt-2 flex flex-wrap gap-2">
    {families.map((f,i)=>clean(f).includes(clean(search))?<button key={f} type="button" className={btn} onClick={()=>{browse(i+variation*families.length);filter("")}}>{f}</button>:null)}
    <span className="hidden only:block">Nenhuma família encontrada.</span>
  </div>}
  <p className="mt-2 text-xs">Combine um dos 65 temas com um padrão e um traçado. Toque na miniatura para aplicar.</p>
  <select aria-label="Família de modelos" className={box} value={themeId} onChange={e=>browse(+e.target.value+variation*families.length)}>
   {families.map((f,i)=><option key={f} value={i}>{f} · {familySize(i)}</option>)}
  </select>
  <select aria-label="Padrão da família" className={box} value={pattern} onChange={e=>view(+e.target.value,trace)}>
   {Array.from({length:patternCount},(_,i)=><option key={i} value={i}>{i+1}. {patternName(i)}</option>)}
  </select>
  <select aria-label="Traçado da família" className={box} value={trace} onChange={e=>view(pattern,+e.target.value)}>
   {Array.from({length:lineCount},(_,i)=><option key={i} value={i}>{i+1}. {lineName(i)}</option>)}
  </select>
  <div className="mt-2 flex items-center justify-between">
   <button className={btn} type="button" onClick={()=>browse((family+familyCount-families.length)%familyCount)}>‹ Variação</button>
   <button className={btn} type="button" onClick={()=>browse((family+families.length)%familyCount)}>Variação ›</button>
  </div>
  <p className="mt-3 text-xs font-bold">{families[themeId]} · {familySize(family).toLocaleString("pt-BR")} modelos</p>
  <label className="block text-xs">Página de texturas
   <select className={box} value={page} onChange={e=>setPage(Number(e.target.value))}>
    {Array.from({length:pageTotal},(_,i)=><option key={i} value={i}>{i+1}. {pageName(i)}</option>)}
   </select>
  </label>
  <div className="mt-2 flex items-center justify-between">
   <button type="button" className={btn} aria-label="Página anterior" onClick={()=>setPage((page+pageTotal-1)%pageTotal)}>‹</button>
   <span>Página {page+1} de {pageTotal}</span>
   <button type="button" className={btn} aria-label="Próxima página" onClick={()=>setPage((page+1)%pageTotal)}>›</button>
  </div>
  {gallery&&<Gallery page={page} family={family} art={a} pick={style=>change({style})}/>}
  <p className="mb-2 mt-3 text-xs">Paleta · {palettes[a.palette]?.[0]}</p>
  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
  {palettes.map(([label,background,second,accent],palette)=><button type="button" key={label} title={label} aria-label={label} aria-pressed={a.palette===palette} className="h-9 rounded-lg border aria-pressed:ring-2 aria-pressed:ring-primary" style={{background:"linear-gradient(125deg,"+background+","+second+" 68%,"+accent+" 69%)"}} onClick={()=>change({palette,background,second,accent})}/>)}
  </div>
 </details>
 <textarea className={box} placeholder="Convite para jovens, sábado às 18h, tema Vencendo o Medo, azul e dourado" value={brief} onChange={e=>type(e.target.value)}/>
 <button type="button" className={btn} disabled={!brief.trim()} onClick={()=>{change(invitation(brief));browse(0);setPage(0)}}>Montar convite</button>
 <button type="button" className={btn} disabled={!previous.current.length} onClick={()=>{const prev=previous.current.shift()!;set(prev);browse(familyOf(prev.style));setPage(pageOf(prev.style))}}>Desfazer</button>
 <select className={box} aria-label="Formato" value={a.format} onChange={e=>change({format:+e.target.value})}>
 {["Feed","Story e Status","Quadrado","Telão","Cartaz"].map((x,i)=><option key={x} value={i}>{x} · {sizes[i]!.join(" × ")}</option>)}</select>
 <div className="grid grid-cols-2 gap-2">
 <select className={box} aria-label="Estilo" value={a.style%styles.length} onChange={e=>{const style=Number(e.target.value)+Math.floor(a.style/styles.length)*styles.length;browse(familyOf(style));change({style})}}>{styles.map((x,i)=><option key={x} value={i}>{x}</option>)}</select>
 <select className={box} aria-label="Paleta" value={a.palette} onChange={e=>{const i=+e.target.value,p=palettes[i]!;change({palette:i,background:p[1],second:p[2],accent:p[3]})}}>{palettes.map((x,i)=><option key={i} value={i}>{x[0]}</option>)}</select>
 </div>
 {field("kicker","Evento")}{field("title","Tema")}{field("when","Data e hora")}{field("where","Endereço")}{field("footer","Chamada")}
 <details><summary className={btn}>Letras, cores e símbolos</summary>
 <select className={box} aria-label="Fonte" value={a.font} onChange={e=>change({font:e.target.value})}>{["sans-serif","serif","monospace","Georgia","Impact","cursive"].map(x=><option key={x}>{x}</option>)}</select>
 {range("scale","Tamanho",55,150)}{range("offset","Posição vertical",35,53)}
 <div className="flex flex-wrap gap-2">{(["background","second","ink","accent"] as const).map((k,i)=><label key={k}>{["Fundo","Gradiente","Texto","Detalhes"][i]}<input className="block" type="color" value={a[k]} onChange={e=>change({[k]:e.target.value})}/></label>)}</div>
 <button className={btn} onClick={()=>change({shadow:!a.shadow})}>{a.shadow?"Tirar sombra":"Adicionar sombra"}</button>
 <button className={btn} onClick={()=>change({align:!a.align})}>{a.align?"Centralizar":"Alinhar à esquerda"}</button>
 <div className="flex flex-wrap">{["✦","✝","♡","✧","☀","❖","✶","★","◆",""].map(v=><button className={btn} key={v} onClick={()=>change({mark:v})}>{v||"Nenhum"}</button>)}</div>
 </details>
 {["Foto de fundo","Logo"].map((label,i)=><label key={label} className="block">{label}<input className={box} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void image(f,!!i);e.target.value=""}}/></label>)}
 {photo&&<>{range("shade","Escurecer fundo",0,100)}<button className={btn} onClick={()=>bg(undefined)}>Remover foto</button></>}
 {logo&&<>{range("logoSize","Tamanho da logo",4,48)}{range("logoX","Horizontal",5,95)}{range("logoY","Vertical",5,95)}{range("cut","Apagar cor do canto superior esquerdo da logo",0,200)}<button className={btn} onClick={()=>brand(undefined)}>Remover logo</button></>}
 <p>Salve a imagem antes de fechar. A cópia do Acervo é uma imagem finalizada.</p>
 </div></>
}
