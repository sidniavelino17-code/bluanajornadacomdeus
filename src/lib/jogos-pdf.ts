import sheets from "@/data/dinamicas/jogos-pdf.json";
import previous from "@/data/dinamicas/jogos.json";

export type ReserveKit = {
  title: string;
  kit: string;
  prep: string;
  items: string[];
  extra?: ReserveKit;
};

// Activity numbers are also used for saved plans, progress and personal edits.
export const gameSheets = sheets.map(({reserve, ...game}) => game);

export function attachGameKits(kits: Record<string, ReserveKit>) {
  sheets.forEach(({title, reserve}, index) => {
    const key = "Jogos e desafios:" + index;
    const extra = kits[key];
    if (title !== reserve.title || !extra || previous[index]?.title !== extra.title) return;
    kits[key] = {...reserve, extra};
  });
}

export function selectKit(kits: Record<string, ReserveKit>, item: {key:string; title:string}) {
  const kit = kits[item.key];
  if (kit?.title === item.title) return kit;
  // An older personal edit may still use “Corrida de Papel”.
  return kit?.extra?.title === item.title ? kit.extra : undefined;
}

export function copyKit(kit: ReserveKit, hideAnswers: boolean) {
  if (hideAnswers && kit.extra) {
    return [kit.title, ...kit.items.filter(line => line.includes(" → "))
      .map(line => "• " + line.split(" → ")[0])].join("\n");
  }
  return [kit.title, kit.kit, "Preparo: " + kit.prep, ...kit.items.map(line => "• " + (hideAnswers ? line.split(" → ")[0] : line))].join("\n");
}

type Kit = Pick<ReserveKit, "kit" | "prep" | "items"> & { extra?: Kit };

export function gameCards(game: {key:string; title:string; category:string}, kit?: Kit) {
  if (!kit) return [];
  const prefix = game.key + "#";
  function cards(source: Kit, id: string, title: string) {
    return source.items.map((text, i) => {
      const [question, answer] = text.split(" → ");
      return {question, answer, id: id + i, title, group: game.category};
    });
  }
  // Keep the old card IDs, including favorites and items already drawn.
  if (!kit.extra) return cards(kit, prefix, game.title);
  return [
    ...cards(kit, prefix + "pdf:", game.title),
    ...cards(kit.extra, prefix, game.title + " · Variação BluAna"),
  ];
}
