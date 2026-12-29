import {identify,normalize,type Part} from "./song-parts";
import {smart} from "./audio-smart";
import type {Preference} from "./audio-smart";
import {options} from "./audio-batch";

export type CatalogItem={title:string;link:string;artist?:string;part?:Part;lyrics?:string;meeting?:string;category?:string};
export type LocalTrack={id:string;title:string;part:Part;file:File};
export type Edit={meeting?:string;category?:string;lyrics?:string};
export function combine(current:CatalogItem[],incoming:CatalogItem[]){
 const rows=[...current];
 for(const item of incoming){
   if(!item.link){
     if(!item.lyrics) continue;
     const id=identify(item.title).id;
     const i=rows.findIndex(r=>identify(r.title).id===id);
     if(i>=0)rows[i]={...rows[i]!,lyrics:item.lyrics};
     continue;
   }
   const index=rows.findIndex(r=>r.link===item.link);
   if(index>=0)rows.splice(index,1,{...rows[index]!,...item});
   else rows.unshift(item);
 }
 return rows;
}
export function cards(items:CatalogItem[],files:LocalTrack[],edits:Record<string,Edit>,history:Preference[]){
 const map=new Map<string,{title:string;items:CatalogItem[];files:LocalTrack[]}>();
 function get(title:string){
   const parsed=identify(title);
   const group=map.get(parsed.id)??{title:parsed.title,items:[],files:[]};
   map.set(parsed.id,group);
   return group;
 }
 for(const item of items)get(item.title).items.push({...item,part:item.part??identify(item.title).part});
 for(const file of files)get(file.title).files.push(file);
 const empty={meeting:"",category:""};
 return Array.from(map,([id,group])=>{
   const edit=edits[id];
   const hint=smart(group.title+".mp3",empty,empty,history);
   const explicit=group.items.find(x=>x.meeting);
   const meeting=edit?.meeting??explicit?.meeting??hint.meeting;
   const cat=edit?.category??explicit?.category??hint.category;
   const category=options(meeting).some(c=>c.id===cat)?cat:"";
   const lyrics=edit?.lyrics??group.items.find(x=>x.lyrics)?.lyrics??"";
   return {...group,id,meeting,category,lyrics};
 });
}
