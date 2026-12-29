import {afterEach,it,expect,vi} from "vitest";
import worker from "../../worker/index";

afterEach(()=>vi.unstubAllGlobals());
const env={BLUANA_OWNER_ID:"me",TELEGRAM_BOT_TOKEN:"dummy",TELEGRAM_OWNER_ID:"22"};
function run(){
  return worker.fetch(new Request("https://example.invalid/catalog",{
    method:"POST",headers:{authorization:"Bearer fake",apikey:"test"},body:'{"offset":0}'
  }),env);
}
it("verifica o serviço sem consultar o bot",async()=>{
  const mock=vi.fn();
  vi.stubGlobal("fetch",mock);
  const res=await worker.fetch(new Request("https://example.invalid/health"),{});
  expect(res.status).toBe(200);
  expect(mock).not.toHaveBeenCalled();
});
it("não consulta Telegram com outra conta",async()=>{
  const mock=vi.fn().mockResolvedValue(Response.json({id:"other"}));
  vi.stubGlobal("fetch",mock);
  expect((await (await run()).json()).error).toContain("Conta diferente");
  expect(mock).toHaveBeenCalledTimes(1);
  expect(mock.mock.calls[0]?.[0]).toBe("https://bluanajornadacomdeus.lovable.app/api/catalog-session");
});
it("retorna só metadados do canal para o titular",async()=>{
  const mock=vi.fn().mockResolvedValueOnce(Response.json({id:"me"}))
    .mockResolvedValueOnce(Response.json({ok:true,result:[{update_id:5,message:{
      from:{id:22},chat:{id:22,type:"private"},text:"https://t.me/cancoesIURD/26"
    }}]}));
  vi.stubGlobal("fetch",mock);
  expect(await (await run()).json()).toEqual({more:false,page:{offset:6,items:[
    {title:"Publicação 26",link:"https://t.me/cancoesIURD/26"}
  ]}});
  expect(mock).toHaveBeenCalledTimes(2);
});

it("recusa páginas HTML sem consultar o bot",async()=>{
  const mock=vi.fn().mockResolvedValue(new Response("<html/>"));
  vi.stubGlobal("fetch",mock);
  expect((await (await run()).json()).error).toContain("publicação");
  expect(mock).toHaveBeenCalledTimes(1);
});
