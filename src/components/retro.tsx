import {useEffect,useState} from "react";
import {importGame,listGames,removeGame,type RetroGame} from "@/lib/retro-library";
import {Gamepad2,Lock} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Dialog,DialogContent,DialogTitle,DialogDescription} from "@/components/ui/dialog";

async function derive(password:string,salt:Uint8Array<ArrayBuffer>){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},key,256);
 return Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,"0")).join("");
}
export function Retro({email}:{email:string}){
 const [open,setOpen]=useState(false);
 return <><Button variant="outline" className="min-h-11" onClick={()=>setOpen(true)}><Gamepad2/> BluAna Retro <Lock/></Button>
 <Dialog open={open} onOpenChange={setOpen}>{open&&<DialogContent>
 <DialogTitle>BluAna Retro</DialogTitle><DialogDescription>Área privada de jogos neste aparelho.</DialogDescription>
 <Gate key={email} storageKey={"bluana:retro:lock:v1:"+email}/>
 </DialogContent>}</Dialog></>;
}
function Gate({storageKey}:{storageKey:string}){
 const [record,setRecord]=useState(()=>{try{return localStorage.getItem(storageKey)}catch{return null}});
 const [unlocked,unlock]=useState(false);
 const [password,setPassword]=useState("");
 const [confirmation,setConfirmation]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function submit(){
  if(busy)return;
  setBusy(true);setError("");
  try{
   const saved=localStorage.getItem(storageKey);
   if(saved){
    const data=JSON.parse(saved);
    if(!Array.isArray(data.salt)||data.salt.length!==16||typeof data.hash!=="string")throw Error();
    if(await derive(password,new Uint8Array(data.salt))!==data.hash){setError("Senha incorreta.");return;}
   }else{
    if(password.length<8||password!==confirmation){setError("Use pelo menos 8 caracteres e confirme a senha.");return;}
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const value=JSON.stringify({salt:Array.from(salt),hash:await derive(password,salt)});
    localStorage.setItem(storageKey,value);setRecord(value);
   }
   unlock(true);
  }catch{setError("Não foi possível verificar ou salvar a senha neste navegador.");}
  finally{setBusy(false);setPassword("");setConfirmation("");}
 }
 if(unlocked)return <div className="space-y-3"><p className="font-semibold">Biblioteca Retro</p><Library storageKey={storageKey}/><ChangePassword storageKey={storageKey} onChanged={()=>{setRecord(localStorage.getItem(storageKey));unlock(false)}}/><Button variant="outline" onClick={()=>unlock(false)}>Bloquear área</Button></div>;
 return <form className="grid gap-3" onSubmit={e=>{e.preventDefault();void submit()}}>
 <label>{record?"Senha de acesso":"Crie sua senha"}<input className="mt-1 block w-full rounded-lg border bg-background p-3" type="password" autoComplete={record?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required maxLength={128}/></label>
 {!record&&<label>Confirme a senha<input className="mt-1 block w-full rounded-lg border bg-background p-3" type="password" autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required maxLength={128}/></label>}
 <p role="status" className="text-sm">{error}</p><Button type="submit" disabled={busy}>{busy?"Verificando…":record?"Desbloquear":"Criar senha e entrar"}</Button>
 <p className="text-xs text-muted-foreground">Proteção local da interface. Não criptografa jogos nem substitui a autenticação da conta.</p>
 </form>;
}

function Library({storageKey}:{storageKey:string}){
 const [games,setGames]=useState<RetroGame[]>([]);
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;void listGames(storageKey).then(v=>{if(active)setGames(v)}).catch(()=>{if(active)setStatus("Armazenamento indisponível.")});return()=>{active=false}},[storageKey]);
 async function add(file:File){setBusy(true);try{await importGame(storageKey,file);setGames(await listGames(storageKey));setStatus("Jogo guardado neste aparelho.");}catch(e){setStatus(e instanceof Error?e.message:"Não foi possível importar.");}finally{setBusy(false)}}
 return <div className="grid gap-3">
 <label className="text-sm">Importar cópia pessoal legal (.gba ou .zip)<input className="block w-full" type="file" accept=".gba,.zip" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void add(f)}}/></label>
 <p className="text-xs text-muted-foreground">Reprodução em desenvolvimento. Nenhum arquivo é enviado à nuvem.</p>
 {games.map(g=><div key={g.id} className="flex items-center justify-between gap-2 rounded-lg border p-2"><span className="break-all">{g.name}</span><Button variant="outline" disabled={busy} onClick={()=>{if(confirm("Remover este jogo do aparelho?")){setBusy(true);void removeGame(storageKey,g.id).then(()=>listGames(storageKey)).then(setGames).catch(()=>setStatus("Não foi possível remover.")).finally(()=>setBusy(false))}}}>Remover</Button></div>)}
 <p role="status" className="text-sm">{status}</p>
 </div>;
}

function ChangePassword({storageKey,onChanged}:{storageKey:string;onChanged:()=>void}){
 const [current,setCurrent]=useState("");const [next,setNext]=useState("");const [repeat,setRepeat]=useState("");const [busy,setBusy]=useState(false);const [status,setStatus]=useState("");
 return <details className="rounded-lg border p-3"><summary>Alterar senha</summary><form className="grid gap-2 mt-3" onSubmit={async e=>{
 e.preventDefault();if(busy)return;setBusy(true);setStatus("");
 try{const raw=localStorage.getItem(storageKey);if(!raw)throw Error("Senha não encontrada.");const data=JSON.parse(raw);
 if(await derive(current,new Uint8Array(data.salt))!==data.hash)throw Error("Senha atual incorreta.");
 if(next.length<8||next!==repeat)throw Error("Confirme a nova senha de pelo menos 8 caracteres.");
 const salt=crypto.getRandomValues(new Uint8Array(16));const hash=await derive(next,salt);
 localStorage.setItem(storageKey,JSON.stringify({salt:Array.from(salt),hash}));onChanged();
 }catch(e){setStatus(e instanceof Error?e.message:"Não foi possível alterar.");}finally{setBusy(false);setCurrent("");setNext("");setRepeat("");}
 }}>
 {([[ "Senha atual",current,setCurrent,"current-password"],["Nova senha",next,setNext,"new-password"],["Confirmar nova senha",repeat,setRepeat,"new-password"]] as const).map(([label,value,set,auto])=><label key={label}>{label}<input className="block w-full rounded border bg-background p-2" type="password" autoComplete={auto} required maxLength={128} value={value} onChange={e=>set(e.target.value)}/></label>)}
 <Button type="submit" disabled={busy}>Alterar e bloquear</Button><p role="status">{status}</p></form></details>;
}
