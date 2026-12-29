export function post(link:string) {
  const id=/^https:\/\/t\.me\/cancoesiurd\/([1-9]\d{0,12})\/?(?:\?single)?$/i.exec(link.trim())?.[1];
  return id ? "https://t.me/cancoesIURD/"+id : "";
}

type Message={
  from?:{id:number}; chat?:{id:number;type:string};
  forward_origin?:{type:string;chat?:{username?:string};message_id?:number};
  audio?:{title?:string;file_name?:string}; caption?:string; text?:string;
};
export type Update={update_id:number;message?:Message};

export function catalogPage(updates:Update[],owner:string) {
  const items=new Map<string,string>();
  let offset=0;
  for(const update of updates){
    offset=Math.max(offset,update.update_id+1);
    const m=update.message;
    if(m?.chat?.type!=="private" || String(m.chat.id)!==owner || String(m.from?.id)!==owner) continue;
    const origin=m.forward_origin;
    const link=origin ? (origin.type==="channel" && origin.chat?.username?.toLowerCase()==="cancoesiurd"
      ? post("https://t.me/cancoesIURD/"+origin.message_id) : "") : post(m.text??"");
    if(!link) continue;
    const title=m.audio?.title?.trim() || m.caption?.trim().split("\n")[0]?.trim()
      || m.audio?.file_name?.replace(/\.[^.]+$/,"").trim() || "Publicação "+link.split("/").pop();
    if(!items.has(link)) items.set(link,title.slice(0,180));
  }
  return {offset,items:Array.from(items,([link,title])=>({link,title}))};
}
