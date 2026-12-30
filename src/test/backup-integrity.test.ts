import {expect,it,vi} from "vitest";
import JSZip from "jszip";
import {restoreBackup} from "@/lib/backup";
const write=vi.hoisted(()=>vi.fn());
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:write,storage:{from:write}}}));
vi.mock("@/lib/library",()=>({currentUserId:async()=>"user",BUCKET:"audio"}));
async function archive(changes:object){
 const zip=new JSZip();
 zip.file("dados.json",JSON.stringify({app:"bluana",version:1,userId:"user",songs:[],slotItems:[],setlistItems:[],...changes}));
 return new File([await zip.generateAsync({type:"arraybuffer"})],"backup.zip");
}
it("rejeita um ZIP sem o áudio antes de tocar nos cadastros",async()=>{
 const file=await archive({songs:[{id:"1",title:"Teste",meetings:[],audio_path:"user/missing.mp3"}]});
 await expect(restoreBackup(file,vi.fn())).rejects.toThrow(/Falta um arquivo/);
 expect(write).not.toHaveBeenCalled();
});
it("rejeita referências quebradas antes de substituir a agenda",async()=>{
 const file=await archive({setlistItems:[{song_id:"inexistente",position:1,meeting_id:"fju"}]});
 await expect(restoreBackup(file,vi.fn())).rejects.toThrow(/referência/);
 expect(write).not.toHaveBeenCalled();
});
