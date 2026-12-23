// Original, locally rendered loops and cues. Only the selected sound is rendered.
export const moods=["Animação","Suspense","Comédia","Vitória","Desafio","Tensão"];
export const cues=["Aplausos","Acerto","Erro","Tambores","Risada","Tempo esgotado","Vitória"];
export function clip(id:number){
  const rate=22050;
  const beat=60/([124,108,112,132,128,144][id]||120);
  const data=new Float32Array(Math.round(rate*(id<6?beat*16:2)));
  function tone(at:number,hz:number,len:number,amp:number,slide=0){
    const start=Math.round(at*rate);
    for(let i=0;i<len*rate && start+i<data.length;i++){
      const t=i/rate;
      const phase=2*Math.PI*t*(hz+slide*t/(2*len));
      const sample=hz?Math.sin(phase)+.19*Math.sin(2*phase):Math.random()*2-1;
      data[start+i]+=amp*sample*Math.min(1,t*250)*(1-t/len)**2;
    }
  }
  if(id<6){
    const roots=[[0,7,9,5],[9,9,5,4],[0,5,7,0],[0,5,7,0],[2,5,9,7],[9,5,2,4]][id];
    const riff=[[0,4,7,12,9,7,4,7],[0,7,12,7,1,7,12,7],[12,7,4,0,7,4,0,12],[0,4,7,12,16,12,7,12],[0,7,3,7,12,7,3,7],[0,1,0,7,0,1,7,12]][id];
    for(let i=0;i<32;i++){
      const t=i*beat/2;
      const root=65.406*2**(roots[i>>3]/12);
      const note=riff[i%8];
      const minor=[2,9].includes(roots[i>>3]);
      if(i%2===0){
        tone(t,145,.16,.33,-105);
        tone(t,root,beat*.98,.27);
      }
      tone(t,0,.045,i%2?.08:.035);
      if(i%4===2)tone(t,0,.16,.13);
      if(i%2||i%8===0||id===5)tone(t,root*4*2**((note+(minor&&note===4?-1:!minor&&note===3?1:0))/12),beat*.55,.13,id===2?-90:0);
    }
  }else if(id===6){
    for(let j=0;j<160;j++)tone(Math.random()*1.7,0,.055,.105);
  }else if(id===9){
    for(let j=0;j<25;j++){tone(j*.06,170,.095,.2,-80);tone(j*.06,0,.07,.1)}
    tone(1.52,0,.46,.26);
  }else if(id===10){
    for(let j=0;j<7;j++){
      tone(j*.21,410-j*24,.19,.23,-145);
      tone(j*.21,820-j*48,.18,.09,-290);
    }
  }else{
    const notes=id===7?[523,784,1047]:id===8?[245,155]:id===11?[880,880,880,1320]:[392,523,659,784,1047];
    notes.forEach((n,i)=>tone(.21*i,n,i===notes.length-1?.85:.31,.24));
  }
  const buf=new ArrayBuffer(44+data.length*2), v=new DataView(buf);
  function tag(at:number,s:string){for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i))}
  tag(0,"RIFF");v.setUint32(4,buf.byteLength-8,true);tag(8,"WAVEfmt ");
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);
  v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,data.length*2,true);
  data.forEach((x,i)=>v.setInt16(44+i*2,Math.tanh(x)*32767,true));
  return new Blob([buf],{type:"audio/wav"});
}
