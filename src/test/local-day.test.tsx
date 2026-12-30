import {renderHook,act,cleanup} from "@testing-library/react";
import {it,expect,vi,afterEach} from "vitest";
import {useLocalDay} from "@/lib/use-local-day";
afterEach(()=>{cleanup();vi.useRealTimers()});
it("acompanha a virada de dia e o retorno ao app",()=>{
 vi.useFakeTimers();
 vi.setSystemTime(new Date(2026,11,31,23,59,59));
 const {result}=renderHook(()=>useLocalDay());
 act(()=>vi.advanceTimersByTime(1200));
 expect(result.current.getFullYear()).toBe(2027);
 vi.setSystemTime(new Date(2027,0,3,10));
 act(()=>{window.dispatchEvent(new Event("focus"));});
 expect(result.current.getDate()).toBe(3);
});
