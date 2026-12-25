import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";
import type { AreaSection } from "@sharadox/platform-web-library/stock-area-words/type";

/**
 * The Stock area's own words (the stock library's screens bring theirs), in English and European Portuguese, Title
 * Case for labels with Portuguese small words in lowercase.
 */
export const STOCK_AREA_WORDS = {
  section: {
    item: { en: "Items", pt: "Artigos" },
    "supplier-order": { en: "Supplier Orders", pt: "Encomendas a Fornecedores" },
    arrival: { en: "Arrivals", pt: "Chegadas" },
    warehouse: { en: "Warehouses and Locations", pt: "Armazéns e Localizações" },
    location: { en: "Location", pt: "Localização" },
    label: { en: "Labels", pt: "Etiquetas" },
  },
  description: {
    item: {
      en: "Stock on hand at each location, what is set aside for jobs, and what is free.",
      pt: "O stock em cada localização, o que está reservado para trabalhos e o que está livre.",
    },
    "supplier-order": {
      en: "What to order, grouped by supplier, then the orders placed and on their way.",
      pt: "O que encomendar, agrupado por fornecedor, e depois as encomendas feitas e a caminho.",
    },
    arrival: {
      en: "Choose the order that arrived, scan the shelf you put it on, and record it.",
      pt: "Escolha a encomenda que chegou, leia a etiqueta da prateleira onde a pôs e registe-a.",
    },
    warehouse: {
      en: "Every warehouse with its shelves and their labels, to print.",
      pt: "Cada armazém com as suas prateleiras e as suas etiquetas, para imprimir.",
    },
  },
  toOrder: {
    title: { en: "To Order", pt: "Por Encomendar" },
    belowMinimum: { en: "Below Minimum", pt: "Abaixo do Mínimo" },
    job: { en: "Job", pt: "Trabalho" },
    noSupplier: { en: "No Supplier Yet", pt: "Ainda Sem Fornecedor" },
    noSupplierText: {
      en: "Add a supplier's price to these items to order them.",
      pt: "Adicione o preço de um fornecedor a estes artigos para os encomendar.",
    },
    create: { en: "Create Draft Order", pt: "Criar Rascunho de Encomenda" },
    created: { en: "Draft order created.", pt: "Rascunho de encomenda criado." },
    quantity: { en: "Quantity", pt: "Quantidade" },
    total: { en: "Total", pt: "Total" },
    nothing: { en: "Nothing to Order", pt: "Nada por Encomendar" },
    nothingText: {
      en: "Items below their minimum show here, grouped by supplier.",
      pt: "Os artigos abaixo do mínimo aparecem aqui, agrupados por fornecedor.",
    },
  },
  arrival: {
    recordText: {
      en: "Choose the order a delivery belongs to, then count what came, line by line, so the stock stays right.",
      pt: "Escolha a encomenda a que uma entrega pertence e conte o que chegou, linha a linha, para o stock ficar certo.",
    },
    order: { en: "Order", pt: "Encomenda" },
    choose: { en: "Choose an Order", pt: "Escolha uma Encomenda" },
    nothing: { en: "Nothing on Its Way", pt: "Nada a Caminho" },
    nothingText: {
      en: "Orders placed with suppliers show here until everything has arrived.",
      pt: "As encomendas feitas a fornecedores aparecem aqui até tudo ter chegado.",
    },
  },
  location: {
    missing: { en: "No Such Location", pt: "Localização Inexistente" },
    missingText: {
      en: "No shelf has this label. Check the code, or scan it again.",
      pt: "Nenhuma prateleira tem esta etiqueta. Verifique o código ou leia-a novamente.",
    },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;

/**
 * The Stock page's sections in its side menu's order (`platformAreas({ sections: { stock: … } })`, each label in the
 * reader's language).
 *
 * @example
 * platformAreas({ locale, allowed, sections: { stock: STOCK_SECTIONS.map(({ key, label }) => ({ key, label: label[locale] })) } });
 */
export const STOCK_SECTIONS: readonly AreaSection[] = (["item", "supplier-order", "arrival", "warehouse"] as const).map(
  (key) => ({ key, label: STOCK_AREA_WORDS.section[key], text: STOCK_AREA_WORDS.description[key] }),
);
