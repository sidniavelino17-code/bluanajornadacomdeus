import {z} from "zod";

export const kinds=["Brincadeira","Pergunta","Roteiro","Mensagem","Música","Efeito","Material"] as const;
export const card=z.object({
 id:z.string().min(1).max(180),title:z.string().max(220),type:z.enum(kinds),folder:z.string(),pack:z.string(),
 goal:z.string(),body:z.string(),answer:z.string(),people:z.string(),time:z.string(),materials:z.string(),tip:z.string(),free:z.string(),
 color:z.string().regex(/^#[0-9a-f]{6}$/i),seconds:z.number().min(0).max(3600),points:z.number().int().min(1).max(100),
 media:z.array(z.string().regex(/^data:(image\/(png|jpeg|webp|gif)|audio\/[\w.+-]+|video\/[\w.+-]+);base64,[A-Za-z0-9+/=]+$/)).max(12)
});
export type Item=z.infer<typeof card>;
export const fresh=(type:Item["type"]="Brincadeira"):Item=>({
 id:crypto.randomUUID(),type,title:"",folder:"",pack:"",goal:"",body:"",answer:"",people:"",time:"",materials:"",tip:"",free:"",color:"#69caff",seconds:30,points:1,media:[]
});
export const tab=z.object({name:z.string().max(32),folder:z.string(),icon:z.string().max(12),color:z.string().regex(/^#[0-9a-f]{6}$/i),grid:z.boolean(),visible:z.boolean(),first:z.boolean()});
export const config=z.object({name:z.string(),tabs:z.array(tab),hidden:z.array(z.string()),labels:z.record(z.string(),z.string()),background:z.string().regex(/^(?:|data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/),tools:z.array(z.string())});
export const defaults=():z.infer<typeof config>=>({name:"Meu BluAna",tabs:[],hidden:[],labels:{},background:"",tools:[]});
export const archive=z.object({version:z.literal(1),items:z.array(card),trash:z.array(card),history:z.array(card),draft:card.nullable(),look:config,profiles:z.array(config)});
export type Archive=z.infer<typeof archive>;
export const empty=():Archive=>({version:1,items:[],trash:[],history:[],draft:null,look:defaults(),profiles:[]});
export function keyText(s:string){return s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ")}
export function put(a:Archive,v:Item):Archive{
 const old=a.items.find(x=>x.id===v.id);
 return {...a,items:[v,...a.items.filter(x=>x.id!==v.id)],history:old?[old,...a.history].slice(0,60):a.history,trash:a.trash.filter(x=>x.id!==v.id),draft:a.draft?.id===v.id?null:a.draft};
}
export function splitText(text:string,type:Item["type"],folder:string){
 const lines=text.replace(/\r/g,"").split("\n").map(x=>x.trim()).filter(x=>x&&!/Página\s+\d+$/i.test(x));
 const marks=lines.map((s,i)=>/^\d{1,3}(?:\s|$)/.test(s)&&/Participantes.*Duração/i.test(lines[i+(/^\d+$/.test(s)?2:1)]??"")?i:-1).filter(i=>i>=0);
 const groups=marks.length?marks.map((n,i)=>[lines[n]!.replace(/^\d+\s*/,""),...lines.slice(n+1,marks[i+1])].filter(Boolean)):lines.join("\n").split(/\n(?=### |(?:Dinâmica|Atividade|Brincadeira)\s+\d+\s*[:.–-])/i).map(s=>s.split("\n"));
 return groups.filter(g=>g[0]).map(([title,...rest])=>{
  const raw=rest.join("\n");
  const meta=raw.match(/Participantes.*?Duração:\s*([^·|]+)·([^|]+)\|\s*Materiais:\s*([\s\S]*?)\nObjetivo\n([\s\S]*?)\n(?:Como realizar|Roteiro do encontro)\n([\s\S]*)/i);
  const x={...fresh(type),title:title!.replace(/^### /,"").slice(0,220),folder,body:raw};
  const reflection=raw.match(/Duração:\s*([^|]+)\|\s*Materiais:\s*(.*?)\nVersículo base\n([\s\S]+?)\nReflexão\n([\s\S]+?)\nAplicação e oração:\s*([\s\S]*)/i);
  if(reflection){
   x.time=reflection[1]!.trim();x.materials=reflection[2]!.trim();x.goal=reflection[3]!;x.body=reflection[4]!;x.tip=reflection[5]!;
  }
  if(meta){
    x.people=meta[1]!.trim();x.time=meta[2]!.trim();x.materials=meta[3]!.trim();
    [x.goal="",x.free=""]=meta[4]!.split(/Opção sem custo:\s*/);
    [x.body="",x.tip=""]=meta[5]!.split(/Dica para o líder:\s*/);
    x.body=x.body.replace(/\n(?!\d+\. )/g," ");
  }
  return x;
 });
}
