import { fireEvent, render, screen } from "@testing-library/react";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { FaithTipsReader } from "@/components/faith-tips-reader";
import tips from "@/data/dicas-de-fe.json";

describe("Dicas de Fé", () => {
  it("abre na capa e oferece o arquivo original para baixar", () => {
    render(<FaithTipsReader />);
    expect(screen.getByRole("status")).toHaveTextContent("Página 1 de 26");
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    expect(screen.getByRole("img")).toHaveAttribute("src", "/dicas-de-fe/pagina-01.webp");
    const download = screen.getByRole("link", { name: "Baixar PDF" });
    expect(download).toHaveAttribute("download");
    expect(download).toHaveAttribute("href", "/50-Dicas-para-a-sua-Fe.pdf");
    const file = readFileSync("public" + download.getAttribute("href"));
    expect(createHash("sha256").update(file).digest("hex")).toBe(
      "39b9e726366eb452dca8063a2972428f919ebcb2c92d381c673abdd4a30fef82",
    );
  });

  it("mantém a página e a Palavra de fé ao alternar entre os dois modos", () => {
    render(<FaithTipsReader />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Texto maior" }));
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("Não deixe que sua língua o faça pecar")).toBeInTheDocument();
    expect(screen.getByText(/Põe guarda, SENHOR/)).toHaveTextContent("(Salmos 141.3)");
    fireEvent.click(screen.getByRole("button", { name: "Original" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", "/dicas-de-fe/pagina-04.webp");
    expect(screen.getByRole("link", { name: /Abrir PDF/ })).toHaveAttribute(
      "href", "/50-Dicas-para-a-sua-Fe.pdf#page=4",
    );
  });

  it("percorre as 50 dicas em ordem, com uma imagem por página e sem passar da última", () => {
    render(<FaithTipsReader />);
    expect(tips).toHaveLength(50);
    expect(tips.filter((tip) => tip.verse)).toHaveLength(24);
    const next = screen.getByRole("button", { name: "Próxima página" });
    for (let page = 1; page <= 26; page++) {
      if (page > 1) fireEvent.click(next);
      const src = screen.getByRole("img").getAttribute("src");
      expect(src).toBe(`/dicas-de-fe/pagina-${String(page).padStart(2, "0")}.webp`);
      expect(readFileSync("public" + src).toString("ascii", 8, 12)).toBe("WEBP");
      if (page > 1) {
        const first = (page - 2) * 2 + 1;
        const articles = screen.getAllByRole("article");
        expect(articles).toHaveLength(2);
        expect(articles[0]).toHaveTextContent(`Dica ${first} de 50`);
        expect(articles[1]).toHaveTextContent(`Dica ${first + 1} de 50`);
      }
    }
    expect(next).toBeDisabled();
    expect(screen.getByText("Cuidado com as companhias")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Página anterior" }));
    expect(screen.getByRole("status")).toHaveTextContent("Página 25 de 26");
  });

  it("permite continuar a leitura mesmo se a imagem não carregar", () => {
    render(<FaithTipsReader />);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("button", { name: "Texto maior" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Começar a ler" }));
    expect(screen.getByText("Acima de tudo, invista na sua salvação")).toBeInTheDocument();
  });
});
