import { fireEvent, render, screen } from "@testing-library/react";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { FaithTipsReader } from "@/components/faith-tips-reader";
import tips from "@/data/dicas-de-fe.json";

describe("Dicas de Fé", () => {
  it("oferece o PDF original para baixar", () => {
    render(<FaithTipsReader />);
    const download = screen.getByRole("link", { name: "Baixar PDF" });
    expect(download).toHaveAttribute("download");
    expect(download).toHaveAttribute("href", "/50-Dicas-para-a-sua-Fe.pdf");
    const file = readFileSync("public" + download.getAttribute("href"));
    expect(createHash("sha256").update(file).digest("hex")).toBe(
      "39b9e726366eb452dca8063a2972428f919ebcb2c92d381c673abdd4a30fef82",
    );
  });

  it("mostra uma dica por vez, em ordem, com os versículos", () => {
    render(<FaithTipsReader />);
    expect(tips).toHaveLength(50);
    expect(tips.filter((tip) => tip.verse)).toHaveLength(24);
    expect(screen.getByLabelText("Dica anterior")).toBeDisabled();
    const next = screen.getByLabelText("Próxima dica");
    tips.forEach((tip, i) => {
      if (i) fireEvent.click(next);
      expect(screen.getByRole("status")).toHaveTextContent(`Dica ${i + 1} de 50`);
      const card = screen.getByRole("article");
      expect(card).toHaveTextContent(tip.title);
      if (tip.verse) expect(card).toHaveTextContent(tip.verse.replace(/\s+/g, " ").trim());
      expect(screen.getByRole("link", { name: "Abrir PDF original" })).toHaveAttribute(
        "href", "/50-Dicas-para-a-sua-Fe.pdf#page=" + (2 + Math.floor(i / 2)),
      );
    });
    expect(next).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Dica anterior"));
    expect(screen.getByRole("status")).toHaveTextContent("Dica 49 de 50");
  });

  it("aceita deslizes horizontais sem trocar a dica durante a rolagem", () => {
    render(<FaithTipsReader />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: "Texto maior" }));
    function swipe(x: number, y: number) {
      const card = screen.getByRole("article");
      fireEvent.touchStart(card, { touches: [{ clientX: 120, clientY: 100 }] });
      fireEvent.touchEnd(card, { changedTouches: [{ clientX: x, clientY: y }] });
    }
    swipe(50, 240);
    expect(screen.getByRole("status")).toHaveTextContent("Dica 8 de 50");
    swipe(30, 105);
    expect(screen.getByRole("status")).toHaveTextContent("Dica 9 de 50");
    swipe(210, 105);
    expect(screen.getByRole("status")).toHaveTextContent("Dica 8 de 50");
    expect(screen.getByRole("button", { name: "Texto maior" })).toHaveAttribute("aria-pressed", "true");
  });
});
