import { expect, test } from "vitest";
import { STOCK_AREA_WORDS, STOCK_SECTIONS } from "@sharadox/platform-web-library/stock-area-words";

test("the stock page's sections, in the side menu's order, in both languages", () => {
  expect(STOCK_SECTIONS.map((section) => section.key)).toEqual(["item", "supplier-order", "arrival", "warehouse"]);
  expect(STOCK_SECTIONS.map((section) => section.label.pt)).toEqual([
    "Artigos",
    "Encomendas a Fornecedores",
    "Chegadas",
    "Armazéns e Localizações",
  ]);
});

test("every word has both languages", () => {
  for (const group of Object.values(STOCK_AREA_WORDS))
    for (const text of Object.values(group)) {
      expect(text.en.length).toBeGreaterThan(0);
      expect(text.pt.length).toBeGreaterThan(0);
    }
});
