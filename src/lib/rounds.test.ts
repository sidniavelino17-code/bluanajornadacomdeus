import {test,expect} from "vitest";
import {variation,draw,escapeText,families,levels,size} from "./rounds";
test("variações únicas e gabaritos de cálculo",()=>{
  const ids=new Set(), prompts=new Set();
  families.forEach((_,f)=>levels.forEach((_,l)=>{
    for(let n=0;n<size;n++){
      const c=variation(f,l,n);
      ids.add(c.id);prompts.add(c.question);
      if(c.question.includes("undefined"))throw Error(c.id);
      if(f===7){
        const [a,b,d]=c.question.match(/\d+/g)!.map(Number);
        expect(Number(c.answer)).toBe([a+b,a-b,a*b,a*b+d][l]);
      }
    }
  }));
  expect(ids.size).toBe(7200);expect(prompts.size).toBe(ids.size);
});
test("sorteio esgotado não repete e a seleção respeita filtros",()=>{
  const pool=[{id:"a"},{id:"b"}];
  expect(draw(pool,["b"])?.id).toBe("a");
  expect(draw(pool,["a","b"])).toBeUndefined();
  expect(draw([],[])).toBeUndefined();
});
test("o guia offline não interpreta comandos HTML",()=>{
  expect(escapeText('<img src="a">&')).toBe('&lt;img src=&quot;a&quot;&gt;&amp;');
});
