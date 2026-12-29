import {expect,it} from "vitest";
import {sharedSelection} from "@/lib/audio-inbox";

it("marca apenas arquivos da entrega atual, mesmo após uma nova leitura",()=>{
  const rows=[undefined,"anterior","atual","atual"].map((shareId,i)=>({
    id:String(i),shareId,owner:"user:1",created:1,file:new File(["x"],"teste.mp3")
  }));
  expect([...sharedSelection(rows,"atual")]).toEqual(["2","3"]);
  expect(sharedSelection(rows,"expirado").size).toBe(0);
});
