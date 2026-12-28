import { expect, it } from "vitest";
import { dayName, layout, modes, move, readDashboard, toggle, widgets } from "@/lib/dashboard";
import { MEETINGS } from "@/lib/meetings";

it("oferece todas as ferramentas sem repetição nos seis modos", () => {
  expect(modes).toHaveLength(6);
  for (const mode of modes) expect(layout(mode).order.slice().sort()).toEqual([...widgets].sort());
});
it("recupera preferências incompletas, inválidas e antigas", () => {
  expect(readDashboard("{")).toEqual({mode:"Reunião", layouts:{}});
  const prefs = readDashboard(JSON.stringify({mode:"desconhecido", layouts:{Música:{order:["dicas","dicas","x"],hidden:1}}}));
  expect(prefs.mode).toBe("Reunião");
  expect(prefs.layouts.Música?.order[0]).toBe("dicas");
  expect(prefs.layouts.Música?.order).toHaveLength(widgets.length);
  expect(prefs.layouts.Música?.hidden).toEqual([]);
});
it("move, amplia e oculta sem mudar outro modo", () => {
  const initial = layout("Reunião");
  const changed = {order:move(initial.order,"player",-1),wide:toggle(initial.wide,"player"),hidden:toggle([],"agenda")};
  expect(changed.order[0]).toBe("player");
  expect(move(changed.order,"player",-1)).toEqual(changed.order);
  expect(toggle(changed.hidden,"agenda")).toEqual([]);
  const result = readDashboard(JSON.stringify({mode:"Música",layouts:{Reunião:changed}}));
  expect(result.layouts.Reunião).toEqual(changed);
  expect(result.layouts.Música).toBeUndefined();
  expect(initial.order[0]).toBe("agenda");
});
it("encontra a agenda da semana e os dois roteiros de domingo", () => {
  for(let i=0;i<7;i++) {
    const day = dayName(new Date(2026,11,27+i,12));
    const meetings = MEETINGS.filter(m=>m.day===day);
    expect(meetings.length).toBeGreaterThan(0);
    if(!i) expect(meetings.map(m=>m.id)).toEqual(expect.arrayContaining(["reuniao-familia","fju"]));
  }
});
