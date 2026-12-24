import {describe,it,expect} from "vitest";
import {preset,parseLook,SIGNATURE_ID} from "@/components/appearance";
describe("appearance compatibility",()=>{
 it("preserves all 113 previous presets and adds Signature",()=>{
  expect(SIGNATURE_ID).toBe(113);
  for(let id=0;id<=SIGNATURE_ID;id++)expect(parseLook(JSON.stringify(preset(id)))).toEqual(preset(id));
 });
 it("persists Signature with customized navigation and accessibility",()=>{
  const look={...preset(SIGNATURE_ID),order:[5,4,3,2,1,0],motion:false,mascot:false,size:2};
  expect(parseLook(JSON.stringify(look))).toEqual(look);
 });
 it("restores original layout",()=>{
  expect(parseLook(JSON.stringify(preset(0)))).toEqual(preset(0));
  expect(preset(0)).toMatchObject({id:0,nav:0,grid:0,color:0,radius:0,space:0,size:0});
 });
 it("rejects corrupted preferences",()=>{
  for(const raw of [null,"{",JSON.stringify({...preset(SIGNATURE_ID),nav:99}),JSON.stringify({...preset(SIGNATURE_ID),order:[0,0,1,2,3,4]}),JSON.stringify({...preset(0),id:114}),JSON.stringify({...preset(0),motion:"false"})])expect(parseLook(raw)).toEqual(preset(0));
 });
});
