const symbols=[
 [
  "Bíblia aberta",
  "M0 6Q-4 3-9 5V-6Q-4-8 0-5Q4-8 9-6V5Q4 3 0 6V-5M3-3H6M-6-3H-3M-6 0H-3M3 0H6"
 ],
 [
  "Igreja",
  "M-6 8V-1L0-6L6-1V8ZM0-6V-10M-2-8H2M-2 8V4A2 2 0 0 1 2 4V8M0-2V1M-1.5 0H1.5"
 ],
 [
  "Peixe",
  "M-9 0Q-2-9 9 5V-5Q-2 9-9 0ZM-5 0h1"
 ],
 [
  "Âncora",
  "M0-4A2 2 0 1 1 .01-4V8M-4-2H4M-8 1Q0 15 8 1M-8 5V1L-4 2M8 5V1L4 2"
 ],
 [
  "Pomba",
  "M-9-1L-3 0Q-7-5-6-9L1-2Q4-6 6-3L9-2L6-1Q4 5-2 4L-8 7L-5 2ZM6-1L8 3L6 4"
 ],
 [
  "Cálice",
  "M-6-8H6Q6 1 0 2Q-6 1-6-8ZM0 2V7M-4 8H4M-5-4H5"
 ],
 [
  "Vela",
  "M-3 8V-1H3V8ZM0-2Q-5-4 0-9Q5-4 0-2ZM-6 8H6M-7-5H-5M5-5H7"
 ],
 [
  "Aliança",
  "M-3-4A5 5 0 1 0-2.99-4M3-4A5 5 0 1 0 3.01-4M0-8V-6M-4-8L-3-6M4-8L3-6"
 ],
 [
  "Escudo",
  "M0-9L7-6V0Q6 5 0 9Q-6 5-7 0V-6ZM0-5V5M-4-1H4"
 ],
 [
  "Chave",
  "M-1-4A4 4 0 1 1-4-1L-9 4L-5 8L-3 6L-5 4L0-1M3-5h1"
 ],
 [
  "Porta",
  "M-7 8H7M-5 8V-3A5 5 0 0 1 5-3V8M-5 8L2 5V-5L-5-3M0 1h-1"
 ],
 [
  "Farol",
  "M-5 8H5L3-3H-3ZM-3-3V-6L0-9L3-6V-3M-5-5L-9-7M5-5L9-7M-4 2H4"
 ],
 [
  "Montanhas",
  "M-10 6L-2-8L6 6ZM3 0L6-5L10 6H6M-5-3L-2-1L1-3"
 ],
 [
  "Mar",
  "M-9-3Q-6-7-3-3T3-3T9-3M-9 1Q-6-3-3 1T3 1T9 1M-9 5Q-6 1-3 5T3 5T9 5"
 ],
 [
  "Árvore",
  "M0-9L6-1H3L8 5H-8L-3-1H-6ZM0 5V9"
 ],
 [
  "Folha",
  "M-6 6Q-11-5 8-8Q8 11-6 6ZM-9 9L4-4M-3 3V-2M0 0H5"
 ],
 [
  "Semente",
  "M0 8V0Q0-6 8-7Q7 0 0 0M0 3Q-7 3-8-4Q-1-4 0 3M-6 8Q0 5 6 8"
 ],
 [
  "Trigo",
  "M0 9V-6M0-5Q-3-7 0-10Q3-7 0-5M0 0L-5-5M0 0L5-5M0 4L-6-1M0 4L6-1M0 8L-6 3M0 8L6 3"
 ],
 [
  "Borboleta",
  "M0-1C-10-15-12 3-5 1C-12 9-2 11 0 2C2 11 12 9 5 1C12 3 10-15 0-1ZM0 2V-4L-2-7M0-4L2-7"
 ],
 [
  "Nuvens",
  "M-6 5A4 4 0 0 1-6-3A6 6 0 0 1 6-3A4 4 0 0 1 6 5Z"
 ],
 [
  "Lua",
  "M4-8A8 8 0 1 0 8 4Q-4 5 4-8ZM6-5V-1M4-3H8"
 ],
 [
  "Gotas",
  "M0-9C-2-5-7 0-6 4A6 6 0 0 0 6 4C7 0 2-5 0-9ZM-3 3Q-3 6 0 6"
 ],
 [
  "Planeta",
  "M0-7A7 7 0 1 0 .01-7M-7 0C-18 10 18-4 7-3"
 ],
 [
  "Arco-íris",
  "M-9 5A9 9 0 0 1 9 5M-6 5A6 6 0 0 1 6 5M-3 5A3 3 0 0 1 3 5"
 ],
 [
  "Troféu",
  "M-5-7H5Q5 2 0 3Q-5 2-5-7M-5-5H-9Q-9 0-4 0M5-5H9Q9 0 4 0M0 3V7M-4 8H4"
 ],
 [
  "Medalha",
  "M-2-1L-7-9H-2L1-4L4-9H8L3-1M0-1A5 5 0 1 0 .01-1M-1 3L0 2V6"
 ],
 [
  "Bola",
  "M0-9A9 9 0 1 1-.01-9M0-4L4-1L2 4H-2L-4-1ZM0-4V-9M4-1L8-3M-4-1L-8-3M2 4L5 7M-2 4L-5 7"
 ],
 [
  "Bandeira",
  "M-6 9V-8Q-2-10 2-7T9-7V2Q6 4 2 2T-6 1"
 ],
 [
  "Raio",
  "M2-9L-7 2H-1L-3 9L7-2H1Z"
 ],
 [
  "Foguete",
  "M-4 2Q-5-5 0-10Q5-5 4 2L7 6L3 5H-3L-7 6ZM0-5A2 2 0 1 0 .01-5M0 6V10M-2 6V8M2 6V8"
 ],
 [
  "Bússola",
  "M0-9A9 9 0 1 0 .01-9M-5 5L-2-2L5-5L2 2ZM-2-2L2 2"
 ],
 [
  "Alvo",
  "M0-8A8 8 0 1 0 .01-8M0-4A4 4 0 1 0 .01-4M0 0L9-9M6-9V-6H9"
 ],
 [
  "Balão de fala",
  "M-8-6H8V4H0L-6 9V4H-8ZM-5-2H5M-5 1H2"
 ],
 [
  "Megafone",
  "M-8-3H-3L8-8V6L-3 2H-8ZM-3-3V2M-6 2L-4 8H0L-2 3"
 ],
 [
  "Microfone",
  "M-3-6A3 3 0 0 1 3-6V0A3 3 0 0 1-3 0ZM-6-1Q-6 6 0 6T6-1M0 6V9M-4 9H4"
 ],
 [
  "Fones",
  "M-8 4V0A8 8 0 0 1 8 0V4M-8 1H-4V7H-8ZM8 1H4V7H8Z"
 ],
 [
  "Violão",
  "M-2-3Q-6-4-6 1C-12 2-7 11-2 8Q0 8 0 5Q6 4 3 0L9-6L6-9ZM-2 0A2 2 0 1 0-1.99 0"
 ],
 [
  "Teclado",
  "M-9-6H9V6H-9ZM-5-6V6M0-6V6M5-6V6M-6-6H-4V0H-6ZM4-6H6V0H4Z"
 ],
 [
  "Som",
  "M-9 0H-7L-5-5L-3 6L0-9L3 9L5-4L7 0H9"
 ],
 [
  "Tambor",
  "M-8-4C-8-8 8-8 8-4V5C8 9-8 9-8 5ZM-8-4Q0 1 8-4M-8-2L-4 6L0-2L4 6L8-2"
 ],
 [
  "Balões",
  "M0-9C10-9 7 2 0 5C-7 2-10-9 0-9ZM0 5Q-3 7 1 9M-4-3Q-4-6-1-6"
 ],
 [
  "Presente",
  "M-7-2H7V8H-7ZM-9-2V-5H9V-2ZM0 8V-5C-10-5-4-13 0-5C4-13 10-5 0-5"
 ],
 [
  "Calendário",
  "M-8-6H8V8H-8ZM-8-2H8M-4-9V-4M4-9V-4M-4 2L-1 5L4 0"
 ],
 [
  "Relógio",
  "M0-9A9 9 0 1 0 .01-9M0-6V0L5 3"
 ],
 [
  "Casa",
  "M-9 0L0-8L9 0M-7-2V8H7V-2M-2 8V2H2V8"
 ],
 [
  "Tenda",
  "M-9 7L2-9M9 7L-2-9M-9 7H9M-4 7L0 1L4 7"
 ],
 [
  "Barco",
  "M-9 3H9L5 8H-5ZM0 3V-9L7 0H0M-2-6L-7 0H-2Z"
 ],
 [
  "Avião de papel",
  "M-9-2L9-8L4 8L-2 3L9-8L-4 1ZM-4 1V7L-1 4"
 ],
 [
  "Câmera",
  "M-9-4H-4L-2-7H2L4-4H9V7H-9ZM0-2A3.5 3.5 0 1 0 .01-2M6-2H7"
 ],
 [
  "Envelope",
  "M-9-6H9V6H-9ZM-9-6L0 1L9-6M-9 6L-2 0M9 6L2 0"
 ],
 [
  "Café",
  "M-7-2H5V4Q5 8-1 8Q-7 8-7 4ZM5 0H8Q10 5 5 5M-4-5L-3-9M0-5L1-9"
 ],
 [
  "Laço",
  "M0 0C-12-15-12 10 0 0C12 10 12-15 0 0ZM0 0L-5 9M0 0L5 9"
 ]
] as const;
export const families=["Originais","Fé e cruz","Ramos","Estrelas","Flores","Vitral","Festa","Louvor","Corações","Coroas","Sol","Cristais","Chamas",...symbols.map(x=>x[0])];
const arrangements=["Brasão","Cantos","Guirlanda","Faixa","Chuva","Selo","Moldura dupla","Lateral"];
function decorate(c:CanvasRenderingContext2D,a:Art,w:number,h:number){
 const id=a.style-12,kind=familyOf(a.style)-1,layout=a.style<524?id%8:8+(a.style-524)%4,u=Math.min(w,h),tau=2*Math.PI;
 c.save();c.lineJoin="round";c.lineCap="round";c.strokeStyle=a.accent;c.fillStyle=a.accent;
 const pattern=kind>=12?new Path2D(symbols[kind-12]![1]):null;
 function motif(x:number,y:number,r:number,angle=0,alpha=.8){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);c.globalAlpha=alpha;c.lineWidth=.052;
  function line(...p:number[]){
   c.beginPath();c.moveTo(p[0]!,p[1]!);for(let j=2;j<p.length;j+=2)c.lineTo(p[j]!,p[j+1]!);c.stroke();
  }
  function oval(x:number,y:number,rx:number,ry:number,tilt=0,fill=false){
   c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau);if(fill)c.fill();else c.stroke();
  }
  function rays(n:number,inner:number,outer:number){
   for(let i=0;i<n;i++){c.rotate(tau/n);line(0,inner,0,outer)}
  }
  if(pattern){c.scale(.1,.1);c.lineWidth=.95;c.stroke(pattern)}
  switch(kind){
   case 0:
    c.fillRect(-.09,-.85,.18,1.8);c.fillRect(-.57,-.32,1.14,.18);
    c.translate(0,-.23);rays(16,.69,.82);break;
   case 1:
    line(0,-.9,0,.95);oval(0,-.69,.12,.26,0,true);
    for(let i=0;i<4;i++)for(const sign of [-1,1])oval(.25*sign,i*.32-.38,.3,.103,sign*-.62,true);
    break;
   case 2:
    for(let i=0;i<4;i++){c.rotate(tau/4);c.beginPath();c.moveTo(0,0);c.lineTo(-.17,.17);c.quadraticCurveTo(0,.44,0,1);c.quadraticCurveTo(0,.44,.17,.17);c.fill()}
    c.rotate(tau/8);rays(4,.3,.63);break;
   case 3:
    for(let i=0;i<10;i++){c.rotate(tau/10);oval(0,.55,.18,.4)}
    oval(0,0,.19,.19,0,true);break;
   case 4:
    oval(0,0,.98,.98);oval(0,0,.88,.88);
    for(let i=0;i<8;i++){c.rotate(tau/8);line(0,.12,.24,.57,0,.88,-.24,.57,0,.12)}
    break;
   case 5:
    for(let i=0;i<9;i++){c.rotate(2.4);c.fillRect(.3+i*.053,-.12,.13,.24);oval(0,i*.08+.2,.055,.055,0,true)}break;
   case 6:
    c.lineWidth=.11;line(-.52,.6,-.52,-.52,.56,-.85,.56,.32);line(-.52,-.29,.56,-.62);
    oval(-.72,.63,.28,.19,-.36,true);oval(.35,.36,.28,.19,-.36,true);break;
   case 7:
    c.beginPath();c.moveTo(0,.85);c.bezierCurveTo(-2,-.6,-.54,-1.17,0,-.43);c.bezierCurveTo(.54,-1.17,2,-.6,0,.85);c.stroke();break;
   case 8:
    line(-.7,.46,-.94,-.47,-.42,-.04,0,-.73,.42,-.04,.94,-.47,.7,.46,-.7,.46);line(-.65,.66,.65,.66);
    for(const j of [-1,0,1])oval(j*.94,j?-.57:-.83,.09,.09,0,true);break;
   case 9:
    oval(0,0,.44,.44,0,true);rays(24,.56,.78);rays(12,.82,.98);break;
   case 10:
    line(-.95,-.25,-.55,-.68,.55,-.68,.95,-.25,0,.85,-.95,-.25,.95,-.25);
    line(-.55,-.68,-.34,-.25,0,.85,.34,-.25,.55,-.68);line(-.34,-.25,0,-.68,.34,-.25);break;
   case 11:
    c.beginPath();c.moveTo(0,.95);c.bezierCurveTo(-1.47,.54,-.1,-.44,-.36,-1);c.quadraticCurveTo(.32,-.57,.2,.04);c.quadraticCurveTo(.55,-.22,.45,-.52);c.bezierCurveTo(1.1,.23,.52,.91,0,.95);c.stroke();
    c.beginPath();c.moveTo(0,.87);c.quadraticCurveTo(-.43,.56,0,.14);c.quadraticCurveTo(.43,.56,0,.87);c.fill();break;
  }
  c.restore();
 }
 function rule(y:number){
  c.globalAlpha=.48;for(const side of [.09,.61])c.fillRect(side*w,h*y,.3*w,u*.002);
 }
 switch(layout){
  case 8:for(const side of [.055,.945])for(let j=0;j<7;j++)motif(w*side,h*(j+1)/8,u*.026,0,.64);break;
  case 9:for(let j=0;j<6;j++)motif(w*(j+.5)/6,h*(.045+j*.024),u*.037,-.2,.7);break;
  case 10:for(const x of [.18,.82])motif(w*x,h*.14,u*.065);rule(.63);break;
  case 11:for(let j=0;j<12;j++){const r=j*tau/12;motif(w*.5+Math.cos(r)*w*.44,h*.48+Math.sin(r)*h*.435,u*.035,0,.45)}break;
  case 0:motif(w*.5,h*.136,u*.084);rule(.14);break;
  case 1:motif(.09*w,.095*h,u*.156,-.28,.6);motif(.93*w,.88*h,u*.18,.28,.46);break;
  case 2:
   for(let i=0;i<15;i++){const t=(i-7)*.18;motif(w*(.5+.43*Math.sin(t)),h*(.35-.28*Math.cos(t)),u*.028,t*.6,i===7?1:.6)}break;
  case 3:
   c.globalAlpha=.12;c.fillRect(0,h*.074,w,h*.12);
   for(let i=0;i<9;i++)motif(w*(i+.5)/9,h*.134,u*(i===4?.048:.029),0,i===4?1:.54);
   break;
  case 4:
   for(let i=0;i<65;i++)motif(((i*47)%67)/67*w,((i*31)%71)/71*h,u*(.012+.008*(i%4)),Math.sin(i)*.5,i%4===0?.35:.16);break;
  case 5:motif(.5*w,.5*h,u*.44,0,.16);motif(.5*w,.13*h,u*.049);rule(.13);rule(.65);break;
  case 6:
   c.globalAlpha=.54;c.lineWidth=.0017*u;
   for(const v of [.026,.035])c.strokeRect(v*u,v*u,w-2*v*u,h-2*v*u);
   for(const x of [.08,.92])for(const y of [.09,.91])motif(w*x,h*y,u*.04);
   break;
  case 7:
   for(let i=0;i<11;i++)motif(.046*w,(i+.5)*h/11,u*.028,0,i%2?.35:.85);
   c.globalAlpha=.55;c.fillRect(.082*w,.025*h,.0018*u,.95*h);break;
 }
 c.restore();
}
export const sizes=[[1080,1350],[1080,1920],[1080,1080],[1920,1080],[1240,1754]] as const;
export const styles=["Órbita","Amanhecer","Moldura","Ondas","Diagonal","Constelação","Arcos","Feixes","Horizonte","Mosaico","Ritmo","Portal",...families.slice(1).flatMap(f=>arrangements.map(name=>f+" · "+name)),...families.slice(-4).flatMap(f=>["Laterais","Cascata","Dupla","Círculo"].map(n=>f+" · "+n))];
export const patterns=["Pérolas","Losangos","Estrelas de quatro pontas","Argolas","Cruzes","Triângulos","Folhagem","Confetes","Colmeia","Faíscas","Ondulação"];
export const placements=["Céu","Rodapé","Laterais","Diagonal","Órbita","Cantos opostos","Cortina","Caminho","Tapete"];
export const patternCount=1+patterns.length*placements.length;
const lines=["Senoide","Serra","Escada","Conchas","Cúpulas","Pregas","Pontas","Pulso","Pétalas","Trança","Torres"];
const paths=["Nascente","Poente","Margens","Medalhão","Espiral","Travessia","Vértices","Arco","Leque"];
export const lineCount=1+lines.length*paths.length;
export const variations=patternCount*lineCount;
export function lineName(id:number){
 return id?lines[(id-1)%lines.length]+" · "+paths[Math.floor((id-1)/lines.length)]:"Sem traçado";
}
export function variationName(id:number){
 const p=id%patternCount,l=Math.floor(id/patternCount);
 return patternName(p)+(l?" / "+lineName(l):"");
}
function lineLayer(c:CanvasRenderingContext2D,a:Art,w:number,h:number){
 const id=Math.floor((a.style%originalCount)/(styles.length*patternCount))-1;
 if(id<0)return;
 const shape=id%lines.length,path=Math.floor(id/lines.length),tau=2*Math.PI;
 const u=Math.min(w,h);
 c.save();c.strokeStyle=a.accent;c.lineJoin="round";c.lineCap="round";
 for(let j=0;j<4;j++){
  c.beginPath();c.globalAlpha=[.58,.37,.25,.16][j]!;c.lineWidth=u*(j===0?.0035:.002);
  for(let k=0;k<=384;k++){
   const t=k/384,f=(t*12)%1,ang=f*tau;
   const wave=[Math.sin(ang),4*Math.abs(f-.5)-1,Math.floor(f*4)/2-.75,
    Math.sqrt(Math.max(0,1-(2*f-1)**2))*2-1,Math.cos(ang)**3,
    f*2-1,Math.pow(Math.abs(2*f-1),5)*2-1,f<.5?-1:1,
    Math.sin(ang)*Math.sin(ang/2),Math.sin(ang+j*1.6),
    f<.22||f>.78?1:-.6][shape]!;
   const d=.019*wave+.013*j,r=t*tau;
   let x=t,y=.095+d;
   switch(path){
    case 1:y=.87-d;break;
    case 2:x=.045+d*.65;y=t;break;
    case 3:x=.5+(.38+d)*Math.cos(r);y=.47+(.37+d)*Math.sin(r);break;
    case 4:x=.5+(.25+.29*t+d)*Math.cos(2*r);y=.45+(.25+.29*t+d)*Math.sin(2*r);c.globalAlpha=.2;break;
    case 5:y=.78-.56*t+d;c.globalAlpha=.22;break;
    case 6:y=.04+.32*Math.min(t,1-t)+d;break;
    case 7:y=.32-.26*Math.sin(Math.PI*t)+d;break;
    case 8:y=.78+.12*Math.sin(Math.PI*t)+d*(1-t*.8);break;
   }
   if(!k)c.moveTo(w*x,h*y);else c.lineTo(w*x,h*y);
  }
  c.stroke();
 }
 c.restore();
}
export const familyCount=families.length*variations;
export const originalCount=styles.length*variations;
const textures=["Persianas","Diagonais","Grade","Pontos","Losangos","Tijolos","Quadrados","Pesponto","Xadrez","Ondas finas","Espinha de peixe"];
const zones=["Topo","Base","Colunas","Faixa oblíqua","Canto superior","Canto inferior","Janela circular","Ampulheta","Ondas"];
export const pageTotal=1+textures.length*zones.length;
export const styleCount=originalCount*pageTotal;
export function pageName(page:number){
 return page===0?"Originais":textures[(page-1)%textures.length]+" · "+zones[Math.floor((page-1)/textures.length)];
}
export function pageOf(style:number){return Math.floor(style/originalCount)}
function textureLayer(c:CanvasRenderingContext2D,a:Art,w:number,h:number){
 const index=pageOf(a.style)-1;
 if(index<0)return;
 const kind=index%textures.length,zone=Math.floor(index/textures.length);
 c.save();c.beginPath();
 switch(zone){
  case 0:c.rect(0,0,w,h*.21);break;
  case 1:c.rect(0,h*.78,w,h*.22);break;
  case 2:c.rect(0,0,w*.115,h);c.rect(w*.885,0,w*.115,h);break;
  case 3:c.moveTo(0,h*.64);c.lineTo(w,h*.13);c.lineTo(w,h*.34);c.lineTo(0,h*.85);break;
  case 4:c.moveTo(0,0);c.lineTo(.7*w,0);c.lineTo(0,.53*h);break;
  case 5:c.moveTo(w,h);c.lineTo(w,.47*h);c.lineTo(.3*w,h);break;
  case 6:c.ellipse(w*.5,h*.5,.42*w,.34*h,0,0,2*Math.PI);break;
  case 7:c.moveTo(0,0);c.lineTo(w,h);c.lineTo(0,h);c.lineTo(w,0);break;
  case 8:c.moveTo(0,h*.23);c.bezierCurveTo(w*.28,0,w*.6,h*.53,w,h*.24);
   c.lineTo(w,h*.41);c.bezierCurveTo(w*.65,h*.64,w*.3,h*.22,0,h*.4);break;
 }
 c.closePath();c.clip();
 c.fillStyle=a.accent;c.strokeStyle=a.accent;
 c.globalAlpha=(zone===6||zone===7)?.16:.27;
 const gap=Math.min(w,h)/22;
 c.lineWidth=gap*.09;
 c.beginPath();
 for(let row=0;row<=Math.ceil(h/gap);row++){
  const y=row*gap;
  if(kind===0||kind===2){c.moveTo(0,y);c.lineTo(w,y)}
  if(kind<3)continue;
  for(let col=-1;col<=Math.ceil(w/gap);col++){
    const x=gap*col;
    switch(kind){
     case 3:c.moveTo(x+gap*.15,y);c.arc(x,y,gap*.15,0,2*Math.PI);break;
     case 4:c.moveTo(x,y);c.lineTo(x+gap,y+gap);c.moveTo(x+gap,y);c.lineTo(x,y+gap);break;
     case 5:c.moveTo(x,y);c.lineTo(x+gap,y);if((row+col)%2===0)c.lineTo(x+gap,y+gap);break;
     case 6:c.rect(x,y,gap*.57,gap*.57);break;
     case 7:c.moveTo(x,y);c.lineTo(x+gap*.54,y);break;
     case 8:if((row+col)%2===0)c.rect(x,y,gap,gap);break;
     case 9:c.moveTo(x,y);c.bezierCurveTo(x+gap*.3,y-gap*.5,x+gap*.7,y+gap*.5,x+gap,y);break;
     case 10:c.moveTo(x,y+(col%2?gap*.5:0));c.lineTo(x+gap,y+(col%2?0:gap*.5));break;
    }
  }
 }
 if(kind===1||kind===2)for(let x=0;x<=w+h;x+=gap){
  c.moveTo(x,0);c.lineTo(kind===1?x-h:x,h);
 }
 if(kind===3||kind===8)c.fill();else c.stroke();
 c.restore();
}
export function patternName(v:number){
 if(!v)return "Original";
 return patterns[(v-1)%patterns.length]+" · "+placements[Math.floor((v-1)/patterns.length)];
}
export function familyOf(style:number){
 const base=style%styles.length;
 return Math.floor((style%originalCount)/styles.length)*families.length+(base<12?0:base<524?1+Math.floor((base-12)/8):61+Math.floor((base-524)/4));
}
const groups=families.map(()=>[] as number[]);
styles.forEach((_,i)=>groups[familyOf(i)]!.push(i));
export function familySize(family:number){return groups[family%families.length]!.length*pageTotal}
export function familyStyles(family:number,page=0){
 const offset=Math.floor(family/families.length)*styles.length+page*originalCount;
 return groups[family%families.length]!.map(i=>i+offset);
}
function patternLayer(c:CanvasRenderingContext2D,a:Art,w:number,h:number){
 const v=Math.floor(a.style/styles.length)%patternCount;
 if(!v)return;
 const shape=(v-1)%patterns.length,mode=Math.floor((v-1)/patterns.length);
 const u=Math.min(w,h),tau=2*Math.PI;
 c.save();c.fillStyle=a.accent;c.strokeStyle=a.accent;c.lineCap="round";c.lineJoin="round";
 function stamp(x:number,y:number,r:number,angle=0,opacity=.45){
  c.save();c.translate(x*w,y*h);c.rotate(angle);c.scale(r*u,r*u);c.lineWidth=.19;c.globalAlpha=opacity;
  c.beginPath();
  switch(shape){
   case 0:c.arc(0,0,.7,0,tau);c.fill();break;
   case 1:c.moveTo(0,-1);c.lineTo(.65,0);c.lineTo(0,1);c.lineTo(-.65,0);c.closePath();c.stroke();break;
   case 2:for(let j=0;j<4;j++){c.rotate(tau/4);c.moveTo(0,-1.2);c.quadraticCurveTo(.08,-.08,1.2,0);c.lineTo(0,0);c.closePath()}c.fill();break;
   case 3:c.arc(0,0,1,0,tau);c.stroke();c.beginPath();c.arc(0,0,.43,0,tau);c.stroke();break;
   case 4:c.fillRect(-.16,-1,.32,2);c.fillRect(-.77,-.42,1.54,.32);break;
   case 5:c.moveTo(-.92,.75);c.lineTo(0,-.88);c.lineTo(.92,.75);c.closePath();c.fill();break;
   case 6:c.moveTo(-.8,.8);c.quadraticCurveTo(-1,-.8,.8,-.8);c.quadraticCurveTo(1,.8,-.8,.8);c.fill();break;
   case 7:c.rotate(.55);c.fillRect(-.85,-.9,.52,1.5);c.fillRect(.27,-.45,.45,1.44);break;
   case 8:for(let j=0;j<6;j++)c.lineTo(Math.cos(j*tau/6),Math.sin(j*tau/6));c.closePath();c.stroke();break;
   case 9:for(let j=0;j<8;j++){c.rotate(tau/8);c.moveTo(0,.37);c.lineTo(0,1.18)}c.stroke();break;
   case 10:for(const y of [-.3,.3]){c.moveTo(-1,y);c.bezierCurveTo(-.35,y-.96,.35,y+.96,1,y)}c.stroke();break;
  }
  c.restore();
 }
 for(let i=0;i<24;i++){
  const t=(i+.5)/24,s=.009+.007*(i%3),q=Math.sin(t*tau);
  switch(mode){
   case 0:stamp(t,.04+.14*((i*13)%23)/23,s,t,.63);break;
   case 1:stamp(t,.982-.009*Math.abs(q),s*.57,tau*t);break;
   case 2:for(const x of [.04,.96])stamp(x,t,.014,0,i%2?.36:.69);break;
   case 3:stamp(t,.86-.73*t,s*1.5,.45,.22);stamp(t,.93-.73*t,.011,.45,.34);break;
   case 4:stamp(.5+.45*Math.cos(t*tau),.49+.39*q,.022,t*tau);break;
   case 5:for(const side of [0,1])stamp(Math.abs(side-.36*t),Math.abs(side-.04-.19*(1-t)*((i*7)%11)/11),s,t,.55);break;
   case 6:for(let j=0;j<3;j++)stamp(t,.026+.048*j+.045*q*q,.012,0,.6-.15*j);break;
   case 7:stamp(.5+.43*Math.sin(t*tau*1.5),t,.024,t*tau,.33);break;
   case 8:for(let j=0;j<4;j++)stamp((i%6+.5)/6,(Math.floor(i/6)+j*4+.5)/16,.021,i%2?.4:0,.21);break;
  }
 }
 c.restore();
}
export const palettes=[
 ["Azul e ouro","#041434","#12439b","#ffd374"],["Oceano","#041830","#085f82","#70efe7"],["Violeta","#160e36","#623296","#f7baff"],["Vinho","#300f24","#891c44","#ffcfac"],["Floresta","#041f20","#126343","#ceff98"],["Grafite","#08090f","#363746","#ffda76"],["Pôr do sol","#45133c","#ab4222","#ffe67a"],["Rosa","#320c37","#8d235a","#ffb7e9"],["Royal","#041444","#183ab3","#a3cfff"],["Terra","#27180e","#75402b","#ffdfa0"], 
 ["Safira","#040d23","#244ec0","#a2eaff"],["Esmeralda","#031f21","#007965","#ffd893"],["Noite de gala","#100f15","#433121","#efc688"],["Lavanda","#160f30","#4f4297","#ece0ff"],["Canela","#230d0b","#8d3724","#ffd5ad"],
 ["Jade","#041919","#155f54","#afffd8"],["Uva","#250633","#741859","#ffd0ef"],["Petróleo","#021928","#165367","#efda96"],["Cereja","#300a17","#9b1834","#ffdfa1"],["Céu estrelado","#050920","#333875","#e1ddff"],
 ["Açaí","#200e22","#5b2c53","#d8ffa2"],["Fogo","#230608","#a32b10","#ffde72"],["Floresta azul","#031427","#146b69","#b8faff"],["Cobre","#170e19","#654235","#ffbc90"],["Neon","#0b061e","#3f187c","#49ffdd"],
 ["Aço","#0b1521","#425468","#eaf4ff"],["Aurora","#120a29","#225284","#86ffbb"],["Oliva","#101907","#495328","#fff2b2"],["Framboesa","#260922","#861952","#ffd3ba"],["Catedral","#051828","#263458","#f4daaf"]
] as const;
export const layouts=["Clássico","Editorial","Faixa de abertura","Data em destaque","Cartão central","Convite solene","Manchete","Festival","Painel de horário","Coluna","Ingresso","Púlpito","Legenda","Moldura aberta","Data no topo","Selo de evento","Minimalista","Destaque lateral"];
const basefinishes=["Original","Aurora de luz","Montanhas","Cristal facetado","Luzes desfocadas","Papel recortado","Palco","Cidade à noite"];
const firstfinishes=[...basefinishes,...["Bruma suave","Raios diagonais","Halo central","Pontos luminosos"].flatMap(effect=>basefinishes.map(name=>name+" · "+effect))];
export const finishes=Array.from({length:100},(_,v)=>firstfinishes.map(name=>v===0?name:name+" · "+["Original","Cristal","Ondas","Pérolas","Estelar","Geométrico","Editorial","Aurora","Clássico","Moderno"][Math.floor(v/10)]+" "+(v%10+1))).flat();
const batch=108;
const perFinish=batch*palettes.length*layouts.length;
const baseframes=["Original","Joias geométricas","Fitas diagonais","Convite clássico","Cantos esportivos"];
const firstframes=[...baseframes,...["Traço fino","Duplo contorno","Pontilhado","Arcos de canto"].flatMap(effect=>baseframes.map(name=>name+" · "+effect))];
export const frames=Array.from({length:100},(_,v)=>firstframes.map(name=>v===0?name:name+" · "+["Original","Cristal","Ondas","Pérolas","Estelar","Geométrico","Editorial","Aurora","Clássico","Moderno"][Math.floor(v/10)]+" "+(v%10+1))).flat();
const perFrame=perFinish*basefinishes.length;
const baselettering=["Original","Alto-relevo","Editorial em itálico","Contorno duplo","Luz neon","Marca-texto","Degradê","Manchete sublinhada"];
const firstlettering=[...baselettering,...["Sombra longa","Placa suave","Traço luminoso","Faixas laterais"].flatMap(effect=>baselettering.map(name=>name+" · "+effect))];
export const lettering=Array.from({length:100},(_,v)=>firstlettering.map(name=>v===0?name:name+" · "+["Original","Cristal","Ondas","Pérolas","Estelar","Geométrico","Editorial","Aurora","Clássico","Moderno"][Math.floor(v/10)]+" "+(v%10+1))).flat();
const perLettering=perFrame*baseframes.length;
const perBatch=perLettering*baselettering.length;
const originalDesigns=BigInt(perBatch)*BigInt(styleCount)/BigInt(batch);
const firstDesigns=originalDesigns*125n;
export const totalDesigns=firstDesigns*1000000n;
export function designAt(input:number|string|bigint){
 const code=BigInt(input);
 if(code<1n||code>totalDesigns)throw new RangeError("Modelo inválido");
 const extra=Number((code-1n)/firstDesigns),variant=Number(((code-1n)%firstDesigns)/originalDesigns),local=Number((code-1n)%originalDesigns);
 const typeface=Math.floor((local%perBatch)/perLettering)+8*Math.floor(variant/25)+40*Math.floor(extra/10000);
 const frame=Math.floor((local%perLettering)/perFrame)+5*Math.floor(variant/5)%25+25*(Math.floor(extra/100)%100);
 const finish=Math.floor((local%perFrame)/perFinish)+8*(variant%5)+40*(extra%100);
 const index=local%perFinish,palette=index%palettes.length;
 const style=Math.floor(local/perBatch)*batch+Math.floor(index/palettes.length)%batch;
 const layout=Math.floor(index/(batch*palettes.length));
 const [,background,second,accent]=palettes[palette]!;
 return {style,palette,layout,finish,frame,typeface,background,second,accent};
}
export function designNumber(a:Pick<Art,"style"|"palette"|"layout"|"finish"|"frame"|"typeface">){
 const extra=Math.floor(a.typeface/40)*10000+Math.floor(a.frame/25)*100+Math.floor(a.finish/40);
 const variant=Math.floor((a.typeface%40)/8)*25+Math.floor((a.frame%25)/5)*5+Math.floor((a.finish%40)/8);
 const local=Math.floor(a.style/batch)*perBatch+(a.typeface%8)*perLettering+(a.frame%5)*perFrame+(a.finish%8)*perFinish+(a.layout*batch+a.style%batch)*palettes.length+a.palette+1;
 return BigInt(extra)*firstDesigns+BigInt(variant)*originalDesigns+BigInt(local);
}
export function invitation(input:string){
 const s=input.trim();
 const title=s.match(/(?:tema|título)\s*[:“"']*\s*([^,;”"']+)/i)?.[1]?.replace(/\s+(?:usando|nas cores|com as cores)\s+.*/i,"").trim();
 const when=s.match(/(?:segunda|terça|quarta|quinta|sexta|sábado|domingo|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)(?:-feira)?(?:\s+às?\s+\d{1,2}(?:h|:)\d{0,2})?/i)?.[0]??s.match(/\d{1,2}(?:h|:)\d{0,2}/)?.[0];
 const color=/dourad/i.test(s)?0:Math.max(0,palettes.findIndex(p=>s.toLowerCase().includes(p[0].toLowerCase())));
 const p=palettes[color]!;
 return {title:(title||s||"Uma nova história").slice(0,100),kicker:/jovens/i.test(s)?"Encontro de jovens":"Convite especial",when:when??"",where:s.match(/(?:local|endereço)\s*:\s*([^;]+)/i)?.[1]??"",footer:"Esperamos por você",style:0,finish:0,frame:0,typeface:0,layout:0,format:0,palette:color,background:String(p[1]),second:String(p[2]),accent:String(p[3]),ink:"#ffffff",font:"sans-serif",shadow:true,scale:100,offset:50,shade:58,mark:"✦",align:false,logoSize:13,logoX:50,logoY:12,cut:0};
}
export type Art=ReturnType<typeof invitation>;
function backdrop(c:CanvasRenderingContext2D,a:Art,w:number,h:number){
 if(!a.finish)return;
 const variant=Math.floor((a.finish%40)/8),extra=Math.floor(a.finish/40);
 c.save();
 const u=Math.min(w,h);
 let seed=1234;
 const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 function glow(x:number,y:number,r:number,color:string,alpha:number){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+"00");
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(x-r,y-r,2*r,2*r);
 }
 function fill(color:string,alpha:number){
  c.closePath();c.globalAlpha=alpha;c.fillStyle=color;c.fill();
 }
 switch(a.finish%8){
  case 1:
   glow(.96*w,.12*h,.74*u,a.accent,.51);
   glow(.03*w,.82*h,.83*u,a.second,.85);
   for(let i=0;i<16;i++){
    c.beginPath();c.moveTo(-w*.15,h*.65);
    c.bezierCurveTo(.3*w,(.85-i*.022)*h,.71*w,h*.15,w*1.15,h*(.36-i*.023));
    c.lineTo(w*1.15,h*(.3-i*.023));
    c.bezierCurveTo(.71*w,h*.04,.35*w,(.82-i*.022)*h,-w*.15,h*.65);
    fill(a.accent,.022);
   }break;
  case 2:
   glow(.77*w,.67*h,.34*u,a.accent,.46);
   for(let j=0;j<5;j++){
    c.beginPath();c.moveTo(0,h);
    for(let i=0;i<=28;i++){
     const y=.66+j*.064+.07*Math.sin(i*.38+j*2)-random()*.064;
     c.lineTo(w*i/28,h*y);
    }
    c.lineTo(w,h);fill(j===0?a.accent:j%2?a.background:a.second,j===0?.19:.73);
   }break;
  case 3:
   for(let i=0;i<20;i++){
    c.beginPath();c.moveTo(.72*w,.38*h);
    for(const j of [i,i+1])c.lineTo(w*(.72+2*Math.cos(j*Math.PI/10)),h*(.38+2*Math.sin(j*Math.PI/10)));
    fill(i%3?a.background:a.accent,.06+random()*.16);
   }break;
  case 4:
   for(let i=0;i<48;i++){
    const x=w*random(),y=h*random(),r=u*(.012+.096*random());
    const opacity=Math.abs(x/w-.5)*.54;
    glow(x,y,r,a.accent,opacity);
    c.beginPath();c.arc(x,y,r*.69,0,Math.PI*2);fill(a.accent,opacity*.36);
   }break;
  case 5:
   for(let i=0;i<6;i++){
    const y=h*(.6+i*.073);
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(.3*w,y-.23*h,.55*w,y+.24*h,w,y-.065*h);
    c.lineTo(w,h);c.lineTo(0,h);fill(i%3===0?a.accent:i%3===1?a.second:a.background,i%3===0?.22:.88);
   }break;
  case 6:
   for(const x of [.15,.85]){
    const g=c.createLinearGradient(0,0,0,h*.88);
    g.addColorStop(0,a.accent);g.addColorStop(1,a.accent+"00");
    c.globalAlpha=.41;c.fillStyle=g;c.beginPath();c.moveTo(w*x,0);c.lineTo(w*(1-x-.32),.88*h);c.lineTo(w*(1-x+.32),.88*h);c.fill();
    glow(x*w,0,.22*u,a.accent,.74);
   }break;
  case 7:
   glow(.32*w,.89*h,.51*u,a.accent,.39);
   for(let i=0;i<32;i++){
    const x=i*w/32,y=h*(.73+random()*.21);
    c.fillStyle=a.background;c.globalAlpha=.9;c.fillRect(x,y,w/32+1,h-y);
    c.fillStyle=a.accent;c.globalAlpha=.47;
    for(let j=0;j<2;j++)for(let top=y+.01*h;top<h;top+=.014*h)
     if(random()<.31)c.fillRect(x+w*(.005+j*.013),top,w*.007,h*.005);
   }break;
 }
 if(variant===1){glow(w*.18,h*.22,u*.62,a.accent,.24);glow(w*.85,h*.8,u*.55,a.second,.5)}
 if(variant===2){c.globalAlpha=.14;c.strokeStyle=a.accent;c.lineWidth=u*.008;for(let i=-4;i<12;i++){c.beginPath();c.moveTo(i*w/8,0);c.lineTo((i+5)*w/8,h);c.stroke()}}
 if(variant===3){c.globalAlpha=.22;c.strokeStyle=a.accent;c.lineWidth=u*.003;for(let i=1;i<=5;i++){c.beginPath();c.ellipse(w/2,h/2,u*(.23+i*.055),u*(.23+i*.055),0,0,Math.PI*2);c.stroke()}}
 if(variant===4){c.fillStyle=a.accent;c.globalAlpha=.25;for(let i=0;i<65;i++){c.beginPath();c.arc(random()*w,random()*h,u*(.002+random()*.006),0,Math.PI*2);c.fill()}}
 if(extra){const motif=Math.floor(extra/10),level=extra%10+1;c.globalAlpha=.12+level*.015;c.strokeStyle=a.accent;c.fillStyle=a.accent;c.lineWidth=u*(.001+level*.0005);for(let i=0;i<12+level;i++){const t=i/(12+level),x=w*t,y=h*(.15+.7*Math.abs(Math.sin(t*Math.PI*(motif+1))));c.beginPath();if(motif%3===0)c.ellipse(x,y,u*.035*level,u*.018*level,motif*.2,0,Math.PI*2);else if(motif%3===1){c.moveTo(x,0);c.lineTo(w-x,h)}else{c.moveTo(x,y);c.lineTo(x+u*.04*level,y+u*.02*level);c.lineTo(x,y+u*.04*level);c.closePath()}c.stroke()}}
 c.restore();
}
function frame(c:CanvasRenderingContext2D,a:Art,w:number,h:number){
 if(!a.frame)return;
 const variant=Math.floor((a.frame%25)/5),extra=Math.floor(a.frame/25);
 const u=Math.min(w,h);
 c.save();
 c.strokeStyle=a.accent;c.fillStyle=a.accent;c.lineWidth=.003;c.lineJoin="round";
 for(let i=0;i<4;i++){
  c.save();c.translate(i%2?w:0,i>=2?h:0);c.scale(i%2?-u:u,i>=2?-u:u);
  function corner(x:number,y:number,len:number){
   c.beginPath();c.moveTo(x,y+len);c.lineTo(x,y);c.lineTo(x+len,y);c.stroke();
  }
  function jewel(x:number,y:number,r:number){
   c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  switch(a.frame%5){
   case 1:
    corner(.02,.02,.17);corner(.03,.03,.105);
    jewel(.048,.048,.008);jewel(.207,.02,.005);jewel(.02,.207,.005);break;
   case 2:
    c.beginPath();c.moveTo(0,0);c.lineTo(.21,0);c.lineTo(0,.16);c.closePath();c.fill();
    c.fillStyle=a.second;c.beginPath();c.moveTo(0,0);c.lineTo(.126,0);c.lineTo(0,.096);c.fill();
    c.beginPath();c.moveTo(0,.177);c.lineTo(.232,0);c.stroke();break;
   case 3:
    c.beginPath();c.moveTo(.015,.22);c.lineTo(.015,.082);
    c.arc(.015,.015,.067,Math.PI/2,0,true);c.lineTo(.22,.015);c.stroke();
    for(let j=0;j<5;j++){
     const t=j*Math.PI/8;
     jewel(.015+.05*Math.cos(t),.015+.05*Math.sin(t),j===2?.006:.003);
    }break;
   case 4:
    c.lineWidth=.007;corner(.022,.022,.087);
    c.globalAlpha=.55;c.lineWidth=.002;corner(.035,.035,.055);
    for(let j=0;j<6;j++){
     c.globalAlpha=1-j*.13;
     c.fillRect(.124+j*.022,.019,.011,.006);
     c.fillRect(.019,.124+j*.022,.006,.011);
    }break;
  }
  if(variant===1){c.lineWidth=.0015;corner(.045,.045,.22)}
  if(variant===2){c.lineWidth=.004;corner(.04,.04,.18);corner(.055,.055,.13)}
  if(variant===3){for(let j=0;j<9;j++){jewel(.04+j*.018,.04,.003);jewel(.04,.058+j*.018,.003)}}
  if(variant===4){c.lineWidth=.003;for(let j=1;j<=3;j++){c.beginPath();c.arc(.035,.035,.035*j,0,Math.PI/2);c.stroke()}}
  if(extra){const motif=Math.floor(extra/10),level=extra%10+1;c.lineWidth=.001+level*.0004;for(let j=0;j<=motif;j++){const d=.025+j*.008;if(motif%3===0)corner(d,d,.08+level*.009);else if(motif%3===1)jewel(d,.04+level*.009,.003+level*.0005);else{c.beginPath();c.arc(d,d,.025+level*.005,0,Math.PI/2);c.stroke()}}}
  c.restore();
 }
 if(a.frame%5===3){
  c.lineWidth=u*.0015;c.globalAlpha=.7;
  c.beginPath();c.moveTo(.015*u,.22*u);c.lineTo(.015*u,h-.22*u);
  c.moveTo(w-.015*u,.22*u);c.lineTo(w-.015*u,h-.22*u);c.stroke();
 }
 c.restore();
}
export function draw(c:CanvasRenderingContext2D,a:Art,photo?:HTMLImageElement,logo?:HTMLImageElement,thumb=0){
 const [w,h]=sizes[a.format]!,u=Math.min(w,h),m=a.style%styles.length;
 const ratio=thumb?thumb/Math.max(w,h):1;
 c.canvas.width=Math.round(w*ratio);c.canvas.height=Math.round(h*ratio);c.scale(ratio,ratio);
 const gradient=c.createLinearGradient(0,0,w*.65,h);
 gradient.addColorStop(0,a.second);gradient.addColorStop(1,a.background);
 c.fillStyle=gradient;c.fillRect(0,0,w,h);
 if(photo){
  const z=Math.max(w/photo.width,h/photo.height);
  c.drawImage(photo,(w-photo.width*z)/2,(h-photo.height*z)/2,photo.width*z,photo.height*z);
  c.globalAlpha=a.shade/100;c.fillStyle=gradient;c.fillRect(0,0,w,h);c.globalAlpha=1;
 }
 backdrop(c,a,w,h);
 textureLayer(c,a,w,h);
 lineLayer(c,a,w,h);
 patternLayer(c,a,w,h);
 c.save();c.strokeStyle=a.accent;c.fillStyle=a.accent;c.globalAlpha=.28;c.lineWidth=u*.002;
 function circle(x:number,y:number,r:number,fill=false){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill)c.fill();else c.stroke()
 }
 if(m>=12)decorate(c,{...a,style:m},w,h);
 else for(let i=0;i<24;i++){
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
 c.textAlign=a.align?"left":"center";c.textBaseline="middle";
 let x=a.align?w*.09:w*.5;
 let width=.82;
 function block(text:string,y:number,size:number,height:number,color:string,weight=700){
  if(!text.trim())return;
  const mode=weight===900?a.typeface%8:0;
  const variant=weight===900?Math.floor((a.typeface%40)/8):0;
  const extra=weight===900?Math.floor(a.typeface/40):0;
  if(mode===7)text=text.toLocaleUpperCase("pt-BR");
  const limit=w*width*(mode===5?.9:mode===2?.92:mode?.96:1);
  let fs=size*u,lines:string[]=[];
  for(;fs>=6;fs-=2){
   c.font=mode===2?"italic 700 "+fs+"px Georgia, serif":weight+" "+fs+"px "+a.font;lines=[];
   let line="";
   for(const word of text.trim().split(/\s+/)){
    const next=(line+" "+word).trim();
    if(line&&c.measureText(next).width>limit){lines.push(line);line=word}else line=next;
   }
   lines.push(line);
   if(lines.length*fs*1.1<=h*height&&lines.every(v=>c.measureText(v).width<=limit))break;
  }
  c.fillStyle=color;
  lines.forEach((l,i)=>{
   const cy=h*y+(i-(lines.length-1)/2)*fs*1.1;
   if(!mode&&!variant&&!extra){c.fillText(l,x,cy,limit);return}
   c.save();
   const span=Math.min(c.measureText(l).width,limit);
   const start=c.textAlign==="left"?x:x-span/2;
   const contrast=color===a.accent?a.ink:a.accent;
   c.lineJoin="round";
   if(extra){const motif=Math.floor(extra/10),level=extra%10+1;c.strokeStyle=a.accent;c.fillStyle=a.accent;c.lineWidth=fs*(.012+level*.004);for(let j=0;j<=motif;j++){const d=fs*(.48+j*.025);if(motif%3===0)c.fillRect(start,cy+d,span,fs*.012*level);else if(motif%3===1)c.strokeRect(start-fs*.08-j*fs*.012,cy-d,span+fs*.16+j*fs*.024,2*d);else{c.strokeText(l,x+fs*.008*j,cy+fs*.008*j,limit)}}c.fillStyle=color}
   if(variant===1){c.fillStyle=a.background;for(let j=6;j>=1;j--)c.fillText(l,x+fs*.015*j,cy+fs*.015*j,limit);c.fillStyle=color}
   if(variant===2){c.fillStyle=a.second;c.fillRect(start-fs*.12,cy-fs*.55,span+fs*.24,fs*1.1);c.fillStyle=color}
   if(variant===3){c.shadowColor=a.accent;c.shadowBlur=fs*.14*ratio;c.strokeStyle=a.accent;c.lineWidth=fs*.045;c.strokeText(l,x,cy,limit)}
   if(variant===4){c.fillStyle=a.accent;c.fillRect(start-fs*.12,cy-fs*.4,fs*.045,fs*.8);c.fillRect(start+span+fs*.075,cy-fs*.4,fs*.045,fs*.8);c.fillStyle=color}
   if(mode===1){
    c.fillStyle=a.background;c.fillText(l,x+fs*.06,cy+fs*.06,limit);
    c.shadowColor="transparent";c.fillStyle=contrast;c.fillText(l,x+fs*.031,cy+fs*.031,limit);c.fillStyle=color;
   }else if(mode===2){
    c.lineWidth=fs*.025;c.strokeStyle=a.background;c.strokeText(l,x,cy,limit);
   }else if(mode===3){
    c.lineWidth=fs*.105;c.strokeStyle=contrast;c.strokeText(l,x,cy,limit);
    c.shadowColor="transparent";c.lineWidth=fs*.072;c.strokeStyle=a.background;c.strokeText(l,x,cy,limit);
   }else if(mode===4){
    c.shadowColor=a.accent;c.shadowBlur=fs*.18*ratio;c.shadowOffsetY=0;
    c.strokeStyle=a.accent;c.lineWidth=.025*fs;c.strokeText(l,x,cy,limit);
    c.fillStyle=a.background;c.fillText(l,x,cy,limit);
    c.shadowColor="transparent";c.lineWidth=.017*fs;c.strokeStyle=color;c.strokeText(l,x,cy,limit);
    c.restore();return;
   }else if(mode===5){
    c.shadowColor="transparent";c.fillStyle=a.accent;
    c.fillRect(start-.1*fs,cy-.51*fs,span+.2*fs,1.02*fs);c.fillStyle=a.background;
   }else if(mode===6){
    const g=c.createLinearGradient(start,cy,start+span,cy);g.addColorStop(0,color);g.addColorStop(.65,contrast);g.addColorStop(1,color);
    c.fillStyle=g;
   }else if(mode===7){
    c.fillStyle=a.accent;c.fillRect(start,cy+fs*.44,span,fs*.042);c.fillStyle=color;
   }
   c.fillText(l,x,cy,limit);c.restore();
  });
 }
 const k=a.layout;
 const mid=Math.max(k===0?.35:.36,Math.min(.53,a.offset/100));
 const top=mid-.228;
 let eventY=top,titleY=mid-.03,markY=mid+.15,dateY=mid+.225,placeY=mid+.32,endY=mid+.425;
 let titleSize=.116,dateSize=.058;
 let left=[1,6,9,12,17].includes(k);
 let titleColor=a.ink,dateColor=a.accent;
 function band(y:number,height:number,start=0,length=1,opacity=.88,color=a.background){
  c.save();c.globalAlpha=opacity;c.fillStyle=color;c.fillRect(w*start,h*(y-height/2),w*length,h*height);c.restore();
 }
 function rule(y:number,start=.09,length=.82){band(y,.002,start,length,.85,a.accent)}
 function side(l:number,y:number,len:number){
  c.fillStyle=a.accent;c.fillRect(w*l,y*h,.006*u,h*len);
 }
 c.save();
 switch(k){
  case 1:rule(top-.05);rule(mid+.135);titleSize=.135;break;
  case 2:band(top,.092);rule(top+.046,0,1);break;
  case 3:if(a.when){band(dateY,.101,.06,.88,1,a.accent);dateColor=a.background;dateSize=.071}else{rule(mid+.15,.09,.3);rule(mid+.15,.61,.3)}break;
  case 4:band(mid-.047,.42,.045,.91,.74);rule(top-.04,.05,.9);markY=mid+.165;break;
  case 5:rule(top+.05,.26,.48);rule(mid+.37,.32,.36);titleSize=.102;break;
  case 6:band(top,.08,.05,.9);side(.052,top-.04,.08);titleSize=.148;titleColor=a.accent;dateColor=a.ink;break;
  case 7:band(titleY,.31,0,1,.72);rule(titleY-.155,0,1);rule(titleY+.155,0,1);titleSize=.15;break;
  case 8:band(mid+.275,.2,.035,.93,.9);side(.035,mid+.175,.2);side(.958,mid+.175,.2);dateSize=.067;break;
  case 9:width=.72;side(.066,top-.04,.7);rule(mid+.365,.09,.24);break;
  case 10:
   band(mid+.29,.31,.055,.89,.85);
   for(let n=0;n<24;n++)rule(mid+.134,.058+n*.037,.021);
   markY=mid+.17;dateY=mid+.24;placeY=mid+.335;endY=mid+.405;break;
  case 11:band(mid+.29,.34,0,1,.85);rule(mid+.12,0,1);markY=mid+.163;break;
  case 12:band(endY,.075);rule(endY-.04,0,1);titleSize=.095;break;
  case 13:
   side(.052,top-.04,.13);rule(top-.04,.052,.23);
   side(.946,mid+.33,.13);rule(mid+.46,.718,.23);break;
  case 14:
   if(a.when){dateY=top;eventY=mid+.225}
   rule(top+.05,.14,.72);rule(top-.05,.14,.72);break;
  case 15:band(top,.09,.065,.87,.9);rule(top-.045,.065,.87);rule(top+.045,.065,.87);titleSize=.126;break;
  case 16:rule(mid+.15,.09,.31);rule(mid+.15,.6,.31);titleSize=.09;dateSize=.045;break;
  case 17:band(mid-.03,.32,.035,.93,.83);side(.035,mid-.19,.32);rule(dateY+.048,.09,.36);titleSize=.125;break;
 }
 c.restore();
 frame(c,a,w,h);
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
 function align(start:boolean){
  c.textAlign=start?"left":"center";x=start?w*.09:w*.5;
 }
 if(a.shadow){c.shadowColor="#0009";c.shadowBlur=14*ratio;c.shadowOffsetY=5*ratio}
 align(a.align||left);
 block(a.kicker.toLocaleUpperCase("pt-BR"),eventY,.036,.065,a.accent);
 block(a.title,titleY,titleSize*a.scale/100,.28,titleColor,900);
 if([6,12,17].includes(k))align(a.align);
 if(k===16)align(false);
 block(a.mark,markY,.04,.045,a.accent);
 if(k===16)align(a.align);
 block(a.when,dateY,dateSize,.082,dateColor);
 block(a.where,placeY,.034,.079,a.ink);
 block(a.footer,endY,.031,.06,a.ink,500);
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
