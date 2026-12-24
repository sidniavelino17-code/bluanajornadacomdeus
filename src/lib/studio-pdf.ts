export async function extract(file:File){
 const moduleUrl="/studio-pdf/pdf.min.mjs";
 const pdf=await import(/* @vite-ignore */ moduleUrl);
 pdf.GlobalWorkerOptions.workerSrc="/studio-pdf/pdf.worker.min.mjs";
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true});
 try{
  const doc=await task.promise;
  const pages:string[]=[];
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i);
   const content=await page.getTextContent();
   let line="",y=Infinity;
   for(const part of content.items){
    if(!("str" in part))continue;
    if(Math.abs(part.transform[5]-y)>4)line+="\n";
    y=part.transform[5];line+=part.str+(part.hasEOL?"\n":" ");
   }
   pages.push(line.trim());page.cleanup();
  }
  return pages.join("\n");
 }finally{await task.destroy()}
}
