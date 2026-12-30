import {expect,it} from "vitest";
import Zip from "jszip";
import {post,unpack} from "@/lib/cancoes";

it("aceita mensagens de canais e grupos, inclusive tópicos privados",()=>{
  expect(post("https://t.me/cancoesiurd/123?single")).toBe("https://t.me/cancoesIURD/123");
  expect(post("https://t.me/cancoesiurdfundos/123")).toBe("https://t.me/cancoesiurdfundos/123");
  expect(post("https://t.me/c/123456/2/99")).toBe("https://t.me/c/123456/2/99");
  for(const link of ["https://t.me/+invite","https://t.me/joinchat/123","https://t.me/grupo","https://t.me/c/123","https://t.me/grupo/0"])expect(post(link)).toBe("");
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
