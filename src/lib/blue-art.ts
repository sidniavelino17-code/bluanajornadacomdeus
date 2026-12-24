export const sizes=[[1080,1350],[1080,1920],[1080,1080],[1920,1080],[1240,1754]] as const;
export const styles=["Órbita","Amanhecer","Moldura","Ondas","Diagonal","Constelação","Arcos","Feixes","Horizonte","Mosaico","Ritmo","Portal"];
export const palettes=[
 ["Azul e ouro","#041434","#12439b","#ffd374"],["Oceano","#041830","#085f82","#70efe7"],["Violeta","#160e36","#623296","#f7baff"],["Vinho","#300f24","#891c44","#ffcfac"],["Floresta","#041f20","#126343","#ceff98"],["Grafite","#08090f","#363746","#ffda76"],["Pôr do sol","#45133c","#ab4222","#ffe67a"],["Rosa","#320c37","#8d235a","#ffb7e9"],["Royal","#041444","#183ab3","#a3cfff"],["Terra","#27180e","#75402b","#ffdfa0"]
] as const;
export function invitation(input:string){
 const s=input.trim();
 const title=s.match(/(?:tema|título)\s*[:“"']*\s*([^,;”"']+)/i)?.[1]?.replace(/\s+(?:usando|nas cores|com as cores)\s+.*/i,"").trim();
 const when=s.match(/(?:segunda|terça|quarta|quinta|sexta|sábado|domingo|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)(?:-feira)?(?:\s+às?\s+\d{1,2}(?:h|:)\d{0,2})?/i)?.[0]??s.match(/\d{1,2}(?:h|:)\d{0,2}/)?.[0];
 const color=/dourad/i.test(s)?0:Math.max(0,palettes.findIndex(p=>s.toLowerCase().includes(p[0].toLowerCase())));
 const p=palettes[color]!;
 return {title:(title||s||"Uma nova história").slice(0,100),kicker:/jovens/i.test(s)?"Encontro de jovens":"Convite especial",when:when??"",where:s.match(/(?:local|endereço)\s*:\s*([^;]+)/i)?.[1]??"",footer:"Esperamos por você",style:0,format:0,palette:color,background:String(p[1]),second:String(p[2]),accent:String(p[3]),ink:"#ffffff",font:"sans-serif",shadow:true,scale:100,offset:50,shade:58,mark:"✦",align:false,logoSize:13,logoX:50,logoY:12,cut:0};
}
export type Art=ReturnType<typeof invitation>;
export function draw(c:CanvasRenderingContext2D,a:Art,photo?:HTMLImageElement,logo?:HTMLImageElement){
 const [w,h]=sizes[a.format]!,u=Math.min(w,h),m=a.style;
 c.canvas.width=w;c.canvas.height=h;
 const gradient=c.createLinearGradient(0,0,w*.65,h);
 gradient.addColorStop(0,a.second);gradient.addColorStop(1,a.background);
 c.fillStyle=gradient;c.fillRect(0,0,w,h);
 if(photo){
  const z=Math.max(w/photo.width,h/photo.height);
  c.drawImage(photo,(w-photo.width*z)/2,(h-photo.height*z)/2,photo.width*z,photo.height*z);
  c.globalAlpha=a.shade/100;c.fillStyle=gradient;c.fillRect(0,0,w,h);c.globalAlpha=1;
 }
 c.save();c.strokeStyle=a.accent;c.fillStyle=a.accent;c.globalAlpha=.28;c.lineWidth=u*.002;
 function circle(x:number,y:number,r:number,fill=false){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill)c.fill();else c.stroke()
 }
 for(let i=0;i<24;i++){
  const t=i/24;
  c.beginPath();
  switch(m){
   case 0:circle(.88*w,.06*h,u*(.17+t*.34));circle(.06*w,h,u*(.08+t*.22));break;
   case 1:circle(w/2,h,u*(.22+t*.5));break;
   case 2:if(i<3)c.strokeRect(u*(.035+t*.18),u*(.035+t*.18),w-u*(.07+t*.36),h-u*(.07+t*.36));break;
   case 3:c.moveTo(0,h*(.78+t*.28));c.bezierCurveTo(w*.35,h*1.1,w*.65,h*(.52+t*.6),w,h*.9);c.stroke();break;
   case 4:c.moveTo(t*w,0);c.lineTo(0,t*h*.36);c.stroke();break;
   case 5:for(let j=0;j<9;j++)circle((t+.015)*w,(j+.5)*h/9,2+(i*j)%6,true);break;
   case 6:circle(0,h/2,u*(.52+t*.36));circle(w,h/2,u*(.52+t*.36));break;
   case 7:c.moveTo(w*.48,h*.49);c.lineTo(w*(.5+Math.cos(t*6.283)),h*(.5+Math.sin(t*6.283)));c.stroke();break;
   case 8:c.fillRect(0,h*(.75+t*.25),w,1+i/3);break;
   case 9:c.strokeRect(t*w,(i%4)*u*.045,w/24,u*.045);c.strokeRect(w-t*w,h-(i%4+1)*u*.045,-w/24,u*.045);break;
   case 10:c.fillRect(t*w,h,w*.023,-u*(.04+Math.abs(Math.sin(i*.65))*.13));break;
   default:c.beginPath();c.ellipse(w/2,h*.48,w*(.31+t*.18),h*(.37+t*.12),0,0,Math.PI*2);c.stroke();
  }
 }
 c.restore();
 if(logo){
  const z=u*a.logoSize/100/Math.max(logo.width,logo.height);
  const lw=logo.width*z,lh=logo.height*z;
  const layer=document.createElement("canvas");layer.width=Math.max(1,lw);layer.height=Math.max(1,lh);
  const ctx=layer.getContext("2d")!;ctx.drawImage(logo,0,0,lw,lh);
  if(a.cut){
   const pixels=ctx.getImageData(0,0,layer.width,layer.height),p=pixels.data;
   for(let i=0;i<p.length;i+=4)if(Math.hypot(p[i]!-p[0]!,p[i+1]!-p[1]!,p[i+2]!-p[2]!)<a.cut)p[i+3]=0;
   ctx.putImageData(pixels,0,0);
  }
  c.drawImage(layer,w*a.logoX/100-lw/2,h*a.logoY/100-lh/2);
 }
 c.textAlign=a.align?"left":"center";c.textBaseline="middle";
 const x=a.align?w*.09:w*.5;
 function block(text:string,y:number,size:number,height:number,color:string,weight=700){
  if(!text.trim())return;
  let fs=size*u,lines:string[]=[];
  for(;fs>=6;fs-=2){
   c.font=weight+" "+fs+"px "+a.font;lines=[];
   let line="";
   for(const word of text.trim().split(/\s+/)){
    const next=(line+" "+word).trim();
    if(line&&c.measureText(next).width>w*.82){lines.push(line);line=word}else line=next;
   }
   lines.push(line);
   if(lines.length*fs*1.1<=h*height&&lines.every(v=>c.measureText(v).width<=w*.82))break;
  }
  c.fillStyle=color;
  lines.forEach((l,i)=>c.fillText(l,x,h*y+(i-(lines.length-1)/2)*fs*1.1,w*.82));
 }
 if(a.shadow){c.shadowColor="#0009";c.shadowBlur=14;c.shadowOffsetY=5}
 const mid=a.offset/100;
 block(a.kicker.toLocaleUpperCase("pt-BR"),mid-.228,.036,.065,a.accent);
 block(a.title,mid-.03,.116*a.scale/100,.285,a.ink,900);
 block(a.mark,mid+.15,.04,.045,a.accent);
 block(a.when,mid+.225,.058,.085,a.accent);
 block(a.where,mid+.32,.034,.084,a.ink);
 block(a.footer,mid+.425,.031,.06,a.ink,500);
}
export function printFile(jpeg:Uint8Array,w:number,h:number){
 const out:BlobPart[]=[];const offsets=[0];let size=0;
 function add(text:string){const bytes=new TextEncoder().encode(text);out.push(bytes);size+=bytes.length}
 function obj(content:string){offsets.push(size);add((offsets.length-1)+" 0 obj\n"+content+"\nendobj\n")}
 add("%PDF-1.4\n");obj("<< /Type /Catalog /Pages 2 0 R >>");obj("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
 const x=w/2,y=h/2;
 obj("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+x+" "+y+"] /Resources << /XObject << /Im 5 0 R >> >> /Contents 4 0 R >>");
 const body="q "+x+" 0 0 "+y+" 0 0 cm /Im Do Q\n";
 obj("<< /Length "+body.length+" >>\nstream\n"+body+"endstream");
 offsets.push(size);add("5 0 obj\n<< /Type /XObject /Subtype /Image /Width "+w+" /Height "+h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.length+" >>\nstream\n");
 out.push(jpeg.slice().buffer);size+=jpeg.length;add("\nendstream\nendobj\n");
 const start=size;add("xref\n0 6\n0000000000 65535 f \n");
 for(const n of offsets.slice(1))add(String(n).padStart(10,"0")+" 00000 n \n");
 add("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF");
 return new Blob(out,{type:"application/pdf"});
}
