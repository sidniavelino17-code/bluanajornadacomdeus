import {useState} from "react";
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
 if(unlocked)return <div className="space-y-3"><p className="font-semibold">Biblioteca Retro</p><p className="text-sm text-muted-foreground">Emulador e importação de jogos em desenvolvimento.</p><Button variant="outline" onClick={()=>unlock(false)}>Bloquear área</Button></div>;
 return <form className="grid gap-3" onSubmit={e=>{e.preventDefault();void submit()}}>
 <label>{record?"Senha de acesso":"Crie sua senha"}<input className="mt-1 block w-full rounded-lg border bg-background p-3" type="password" autoComplete={record?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required maxLength={128}/></label>
 {!record&&<label>Confirme a senha<input className="mt-1 block w-full rounded-lg border bg-background p-3" type="password" autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required maxLength={128}/></label>}
 <p role="status" className="text-sm">{error}</p><Button type="submit" disabled={busy}>{busy?"Verificando…":record?"Desbloquear":"Criar senha e entrar"}</Button>
 <p className="text-xs text-muted-foreground">Proteção local da interface. Não criptografa jogos nem substitui a autenticação da conta.</p>
 </form>;
}
