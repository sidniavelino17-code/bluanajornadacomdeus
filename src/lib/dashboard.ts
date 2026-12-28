export const modes = ["Reunião", "Música", "Dinâmicas", "Espiritual", "Criador", "Noturno"] as const;
export type Mode = typeof modes[number];
export const widgets = ["agenda", "player", "biblioteca", "dinamicas", "biblia", "dicas", "mensagens", "criar"] as const;
export type Widget = typeof widgets[number];
const first: Record<Mode, Widget[]> = {
  Reunião: ["agenda", "player", "mensagens"],
  Música: ["player", "biblioteca", "agenda"],
  Dinâmicas: ["dinamicas", "criar", "agenda"],
  Espiritual: ["biblia", "dicas", "mensagens"],
  Criador: ["criar", "mensagens", "dinamicas"],
  Noturno: ["player", "biblia", "dicas"],
};
export type Layout = { order: Widget[]; wide: Widget[]; hidden: Widget[] };
export type Dashboard = { mode: Mode; layouts: Partial<Record<Mode, Layout>> };

export function layout(mode: Mode): Layout {
  return { order: [...new Set([...first[mode], ...widgets])], wide: [first[mode][0]!], hidden: [] };
}

function list(input: unknown): Widget[] {
  return Array.isArray(input) ? [...new Set(input.filter(x => widgets.includes(x)))] : [];
}

export function readDashboard(raw: string | null): Dashboard {
  const result: Dashboard = { mode: "Reunião", layouts: {} };
  try {
    const data = JSON.parse(raw ?? "{}");
    if (modes.includes(data?.mode)) result.mode = data.mode;
    for (const mode of modes) {
      const saved = data?.layouts?.[mode];
      if (!saved || !Array.isArray(saved.order)) continue;
      result.layouts[mode] = {
        order: [...new Set([...list(saved.order), ...layout(mode).order])],
        hidden: list(saved.hidden), wide: list(saved.wide),
      };
    }
  } catch { /* Use defaults if the local copy is incomplete. */ }
  return result;
}

export function move(order: Widget[], id: Widget, offset: -1 | 1) {
  const index = order.indexOf(id);
  const target = index + offset;
  if (index < 0 || target < 0 || target >= order.length) return order;
  const next = order.slice();
  next.splice(index, 1);
  next.splice(target, 0, id);
  return next;
}

export function toggle(list: Widget[], id: Widget) {
  return list.includes(id) ? list.filter(x => x !== id) : [...list, id];
}

export function dayName(date: Date) {
  return ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"][date.getDay()];
}
