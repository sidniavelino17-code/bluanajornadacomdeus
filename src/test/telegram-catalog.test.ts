import {expect,it} from "vitest";
import {catalogPage} from "@/lib/telegram-catalog";

const message={from:{id:42},chat:{id:42,type:"private"},audio:{title:"Paz",file_id:"private"},
  forward_origin:{type:"channel",chat:{username:"cancoesIURD"},message_id:7}};
it("guarda apenas título e link, sem duplicar",()=>{
  expect(catalogPage([{update_id:1,message},{update_id:2,message}],"42")).toEqual({
    offset:3,items:[{title:"Paz",link:"https://t.me/cancoesIURD/7"}]
  });
});
it("ignora grupos, outros usuários e outros canais",()=>{
  expect(catalogPage([
    {update_id:3,message:{...message,chat:{type:"group",id:42}}},
    {update_id:4,message:{...message,from:{id:99}}},
    {update_id:5,message:{...message,forward_origin:{...message.forward_origin,chat:{username:"outro"}}}},
  ],"42")).toEqual({offset:6,items:[]});
});
