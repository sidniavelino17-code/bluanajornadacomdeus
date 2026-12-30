import {Plus,Music,FolderOpen,Send,RefreshCw,Settings,FileAudio} from "lucide-react";
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator} from "@/components/ui/dropdown-menu";

export function LibraryActions({playing,create}:{playing:boolean;create:()=>void}){
 function open(id:string){
   const section=document.getElementById("library-import");
   const target=document.getElementById(id);
   section?.setAttribute("open","");
   if(id==="library-catalog")target?.setAttribute("open","");
   if(id==="library-files"&&target instanceof HTMLInputElement&&!target.disabled)target.click();
   requestAnimationFrame(()=> (target??section)?.scrollIntoView({block:"center"}));
 }
 return <DropdownMenu>
   <DropdownMenuTrigger aria-label="Adicionar ou importar música" className={"fixed right-4 z-40 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-2 ring-background transition-transform active:scale-95 lg:right-8 "+(playing?"bottom-[calc(15.5rem+env(safe-area-inset-bottom))] lg:bottom-44":"bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6")}>
     <Plus className="size-7"/>
   </DropdownMenuTrigger>
   <DropdownMenuContent align="end" side="top" sideOffset={10} collisionPadding={12} className="w-64 max-w-[90vw] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-2xl p-2 [&_[role=menuitem]]:min-h-11 [&_[role=menuitem]]:gap-3">
     <DropdownMenuItem onSelect={()=>open("library-files")}><FileAudio/>Importar do celular</DropdownMenuItem>
     <DropdownMenuItem asChild><a href="https://t.me/BluanaMusicbot" target="_blank" rel="noopener noreferrer"><Send/>Abrir bot do Telegram</a></DropdownMenuItem>
     <DropdownMenuItem onSelect={()=>open("library-folders")}><FolderOpen/>Importar pasta ou ZIP</DropdownMenuItem>
     <DropdownMenuItem onSelect={create}><Music/>Cadastrar música</DropdownMenuItem>
     <DropdownMenuSeparator/>
     <DropdownMenuItem onSelect={()=>window.dispatchEvent(new Event("bluana-sync-now"))}><RefreshCw/>Sincronizar agora</DropdownMenuItem>
     <DropdownMenuItem onSelect={()=>open("library-catalog")}><Settings/>Importações e ajustes</DropdownMenuItem>
   </DropdownMenuContent>
 </DropdownMenu>;
}
