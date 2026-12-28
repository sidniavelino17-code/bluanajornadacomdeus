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
  const worker = readFileSync("public/receber/audio-sw.js","utf8");
  const target = JSON.parse(readFileSync("public/manifest.webmanifest","utf8")).share_target;
  let posts = 0;
  const server = createServer((req,res)=>{
    if(req.method==="POST"){ posts++; res.end(); return; }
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

  assert.equal(posts,0);
});
