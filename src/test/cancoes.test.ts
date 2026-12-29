import {expect,it} from "vitest";
import Zip from "jszip";
import {post,unpack} from "@/lib/cancoes";

it("aceita só publicações do canal escolhido",()=>{
  expect(post("https://t.me/cancoesiurd/123?single")).toBe("https://t.me/cancoesIURD/123");
  expect(post("https://t.me/cancoesiurdfundos/123")).toBe("");
  expect(post("https://t.me.example/cancoesIURD/123")).toBe("");
});
it("separa áudio de subpastas e ignora documentos",async()=>{
  const zip=new Zip();
  zip.file("pasta/teste.mp3","teste");
  zip.file("texto.txt","texto");
  const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE"});
  const files=await unpack(new File([blob],"teste.zip"));
  expect(files.map(f=>f.name)).toEqual(["teste.mp3"]);
});
