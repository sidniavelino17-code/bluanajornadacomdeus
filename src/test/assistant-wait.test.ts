import {expect,it,vi} from "vitest";
import {waitForAssistant} from "../lib/assistant-wait";
it("encerra a espera mesmo se o serviço não responder",async()=>{
 vi.useFakeTimers();
 try {
  const result=expect(waitForAssistant(new Promise(()=>{}))).rejects.toThrow(/Tempo/);
  await vi.advanceTimersByTimeAsync(45000);
  await result;
 }finally{vi.useRealTimers()}
});
it("libera temporizadores após sucesso e falha",async()=>{
 vi.useFakeTimers();
 try{
  expect(await waitForAssistant(Promise.resolve("ok"))).toBe("ok");
  await expect(waitForAssistant(Promise.reject(new Error("offline")))).rejects.toThrow("offline");
  expect(vi.getTimerCount()).toBe(0);
 }finally{vi.useRealTimers()}
});
