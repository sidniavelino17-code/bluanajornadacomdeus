// @vitest-environment jsdom
import {it,expect} from "vitest";
import {render,fireEvent} from "@testing-library/react";
import {ActivityDetails} from "../components/activity-details";
it("abre apenas a ficha escolhida e preserva o rascunho",()=>{
 const view=render(<>{Array.from({length:535},(_,i)=>
  <ActivityDetails key={i} summary={<summary>{i}</summary>}>{()=> <input aria-label="Notas"/>}</ActivityDetails>)}</>);
 expect(view.container.querySelectorAll("input")).toHaveLength(0);
 const item=view.container.querySelector("details")!;
 function toggle(open:boolean){item.open=open;fireEvent(item,new Event("toggle"))}
 toggle(true);
 expect(view.container.querySelectorAll("input")).toHaveLength(1);
 const input=view.container.querySelector("input")!;
 fireEvent.change(input,{target:{value:"teste"}});
 toggle(false);
 toggle(true);
 expect(view.container.querySelector("input")?.value).toBe("teste");
 view.unmount();
});
