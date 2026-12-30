import type { Item } from "./studio";

export function preparationKind(task:string){
  switch(task){
    case "brincadeira": return "Brincadeira";
    case "perguntas": return "Pergunta";
    case "reflexao": return "Mensagem";
    default: return "Roteiro";
  }
}
export function validDuration(minutes:number){
  return Number.isInteger(minutes) && minutes>=5 && minutes<=240;
}
export function combineCatalog(local:Item[], official:Item[]){
  const ids=new Set(local.map(item=>item.id));
  return [...local,...official.filter(item=>!ids.has(item.id))];
}
export function mayPublish(metadata:unknown){
  return !!metadata && typeof metadata==="object" && "studio_admin" in metadata && metadata.studio_admin===true;
}
export function changeCatalog(items:Item[],revision:string,change:{item:Item;remove:boolean;revision:string}){
  if(change.revision!==revision)throw new Error("Recarregue o acervo oficial antes de editar");
  const {item,remove}=change;
  if(!remove&&(!item.title.trim()||item.media.length))throw new Error("Publique somente texto com título");
  const remaining=items.filter(x=>x.id!==item.id);
  return remove?remaining:[item,...remaining];
}
