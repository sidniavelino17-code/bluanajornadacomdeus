import { test } from "node:test";
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import ts from "typescript";

const executablePath = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", chromium.executablePath()].find(p => p && existsSync(p));

test("Receber áudio localmente, recuperar após recarregar e separar contas", {
  skip: !executablePath && !process.env.CI, timeout: 30000,
}, async t => {
  const source = readFileSync("src/lib/audio-inbox.ts","utf8");
  const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  const checkModule = ts.transpileModule(readFileSync("src/lib/audio-check.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  const worker = readFileSync("public/receber/audio-sw.js","utf8");
  const target = JSON.parse(readFileSync("public/manifest.webmanifest","utf8")).share_target;
  let posts = 0;
  const server = createServer((req,res)=>{
    if(req.method==="POST"){ posts++; res.end(); return; }
    if(req.url==="/check.js"){res.setHeader("Content-Type","text/javascript");res.end(checkModule);return;}
    if(req.url==="/receber/audio-sw.js" || req.url==="/lib.js"){
      res.setHeader("Content-Type","text/javascript");
      res.end(req.url==="/lib.js"?js:worker);
      return;
    }
    res.setHeader("Content-Type","text/html");
    res.end(`<form action="${target.action}" method="${target.method}" enctype="${target.enctype}"><input type=file multiple name="${target.params.files[0].name}"><button>Test</button></form>`);
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>server.close());
  const browser=await chromium.launch({executablePath});
  t.after(()=>browser.close());
  const p=await browser.newPage()
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>t.diagnostic(e.message))
 await p.goto('http://127.0.0.1:'+server.address().port+'/')
 await p.evaluate(async()=>{const w=await navigator.serviceWorker.register('/receber/audio-sw.js',{scope:'/receber/'});await new Promise(r=>{const t=setInterval(()=>{if(w.active?.state==='activated'){clearInterval(t);r()}},50)})})
 async function submit(files){
 await p.setInputFiles('input',files.map(([name,mimeType])=>({name,mimeType,buffer:Buffer.from('fixture')})))
 await p.click('button');await p.waitForURL('**/biblioteca#entrada-*')
 return p.evaluate(()=>location.hash.slice(9))
 }
 let ticket=await submit([['a.mp3','audio/mpeg'],['b.ogg','audio/ogg']])
 assert.equal(ticket.length,36)
 let ids=await p.evaluate(async ticket=>{const {inbox}=await import('/lib.js');const x=await inbox('one',{ticket});return x.map(e=>e.id)},ticket)
 assert.equal(ids.length,2)
 await p.reload()
 const check=await p.evaluate(async({ticket,ids})=>{
 const {inbox}=await import('/lib.js')
 const other=await inbox('two',{ticket,remove:ids[0]})
 const stored=await inbox('one')
 const left=await inbox('one',{remove:ids[0]})
 const added=await inbox('one',{add:[new File(['a'],'a.wav')]})
 const remaining=await inbox('one',{remove:added.map(e=>e.id)})
 return [other.length,stored.length,await stored[0].file.text(),left.length,added.length,remaining.length]
 },{ticket,ids})
 assert.deepEqual(check,[0,2,'fixture',1,2,0])
 assert.equal(await submit([['a.txt','text/plain']]),'invalido')

  const audioCheck=await p.evaluate(async()=>{
    const {signature,readable}=await import('/check.js');
    // Synthetic PCM silence, no music or network.
    const bytes=new Uint8Array(1644);
    const view=new DataView(bytes.buffer);
    const tag=(at,s)=>bytes.set(new TextEncoder().encode(s),at);
    tag(0,"RIFF");view.setUint32(4,1636,true);tag(8,"WAVEfmt ");
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,8000,true);view.setUint32(28,16000,true);view.setUint16(32,2,true);
    view.setUint16(34,16,true);tag(36,"data");view.setUint32(40,1600,true);
    const file=new File([bytes],"a.wav",{type:"audio/wav"});
    const copy=new File([bytes],"b.wav");
    const invalid=new File(["bad"],"bad.mp3",{type:"audio/mpeg"});
    const large=new Uint8Array(2097160);
    const before=await signature(new Blob([large]));
    large[large.length-1]=1;
    return [await readable(file),await readable(invalid),await signature(file)===await signature(copy),before!==await signature(new Blob([large]))];
  });
  assert.deepEqual(audioCheck,[true,false,true,true]);
  assert.equal(posts,0);
});
