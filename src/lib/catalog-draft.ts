import type {cards} from "./song-cards";
import {normalize} from "./song-parts";
export type CatalogGroup=ReturnType<typeof cards>[number];
export function catalogDraft(group:CatalogGroup){
 const pick=(codes:string[])=>codes.map(code=>group.files.find(t=>t.part===code)?.file).find(Boolean);
 return {
  title:group.title,artist:group.items.find(i=>i.artist&&normalize(i.artist)!=="fundos")?.artist||"",
  lyrics:group.lyrics,meeting:group.meeting,category:group.category,
  audio:pick(["V","P","B"]),backing:pick(["F"]),chorus:pick(["R","PR","BR"])
 };
}
export type CatalogDraft=ReturnType<typeof catalogDraft>;
