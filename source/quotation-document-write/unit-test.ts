import { expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { writeQuotationDocument } from "@sharadox/platform-web-library/quotation-document-write";
import { TEST_CLIENT, TEST_QUOTATION } from "@sharadox/platform-web-library/test-document-fixture";

const zero = createMoney(0, "EUR");

const configuration = {
  ...EXAMPLE_PLATFORM_CONFIGURATION,
  words: { pt: { "platform.item_type.sofa": "Estofo de Sofá" } },
};
const input = {
  quotation: TEST_QUOTATION,
  client: TEST_CLIENT,
  configuration,
  locale: "pt",
  siteAddress: "https://platform.example.com",
  steps: configuration.paymentSchedule,
  itemTypes: new Map([
    ["i1", "sofa"],
    ["i2", "cushion"],
  ]),
  materials: new Map([["i1", ["Linen, Natural"]]]),
  terms: { sentences: ["Válido por 30 dias."], version: "2026-12-placeholder", sha256: "a".repeat(64) },
};
const space = (text: string) => text.replaceAll("\u00a0", " ");

test("writes a quotation in the client's language, line by line, with its totals per tax rate", () => {
  const document = writeQuotationDocument(input);
  expect(document.language).toBe("pt-PT");
  expect(document.title).toBe("Orçamento 2026/1");
  expect(document.client).toEqual({
    left: [
      { label: "Nome", value: "Ana Silva" },
      { label: "Email", value: "ana@example.com" },
      { label: "Morada", value: "Rua Nova 2, 8135-100 Almancil" },
    ],
    right: [
      { label: "Data", value: "21/12/2026" },
      { label: "Válido Até", value: "20/01/2027" },
      { label: "Telefone", value: "+351 912 345 678" },
      { label: "NIF", value: "123456789" },
    ],
  });
  expect(document.columns.map((column) => column.label)).toEqual(["Artigo", "Quantidade", "Preço", "Total"]);
  expect(
    document.rows.map((row) => ({
      ...row,
      values: Object.fromEntries(Object.entries(row.values).map(([k, v]) => [k, space(v)])),
    })),
  ).toEqual([
    { values: { item: "Sofa, three seats", quantity: "1", price: "800,00 €", total: "800,00 €" } },
    { values: { item: "Estofo de Sofá · Linen, Natural" }, note: true },
    { values: { item: "Desconto · Opening offer", total: "-50,00 €" }, note: true },
    { values: { item: "Cushions", quantity: "2,5 m", price: "80,00 €", total: "200,00 €" } },
  ]);
  expect(document.totals.map((row) => ({ ...row, value: space(row.value) }))).toEqual([
    { label: "Referral RUICOSTA", value: "-47,50 €" },
    { label: "Subtotal", value: "733,74 €" },
    { label: "IVA (23%)", value: "168,76 €" },
    { label: "Total + IVA", value: "902,50 €", emphasis: true },
  ]);
  expect(document.payment.title).toBe("Pagamento");
  expect(document.payment.lines.map(space)).toEqual([
    "50% · Na Aceitação · 451,25 €",
    "50% · Antes da Entrega ou do Levantamento · 451,25 €",
    "Transferências bancárias para o IBAN PT50 0002 0123 1234 5678 9015 4.",
    "Banco · Example Bank",
  ]);
  expect(document.online).toEqual({
    text: "Veja e aceite este orçamento online:",
    address: "https://platform.example.com/pt/quotation/01940000-0000-7000-8000-000000000001",
  });
  expect(document.terms).toEqual({
    title: "Termos e Condições",
    sentences: ["Válido por 30 dias."],
    version: `Versão 2026-12-placeholder · SHA-256 ${"a".repeat(64)}`,
  });
  expect(document.pageLabel(2, 2)).toBe("Página 2 de 2");
});

test("dates it when sent, and leaves out what the client and the company didn't give", () => {
  const { iban, bank, ...documents } = configuration.documents;
  void [iban, bank];
  const document = writeQuotationDocument({
    ...input,
    locale: "en",
    configuration: { ...configuration, documents },
    quotation: {
      ...TEST_QUOTATION,
      total: zero,
      facts: { ...TEST_QUOTATION.facts, sentAt: new Date("2026-12-22T23:30:00Z") },
      lines: [{ ...TEST_QUOTATION.lines[1]!, unit: "square-meter" }],
    },
    client: {
      ...TEST_CLIENT,
      emails: [],
      telephones: [],
      addresses: [],
      taxNumber: { countryCode: "ES", value: "X1234567L" },
    },
  });
  expect(document.client).toEqual({
    left: [{ label: "Name", value: "Ana Silva" }],
    right: [
      { label: "Date", value: "22/12/2026" },
      { label: "Valid Until", value: "20/01/2027" },
      { label: "NIF", value: "ES X1234567L" },
    ],
  });
  expect(document.rows[0]!.values.quantity).toBe("2.5 m²");
  expect(document.payment.lines).toEqual([]);
  expect(writeQuotationDocument({ ...input, terms: { sentences: [], version: "2027-01" } }).terms.version).toBe(
    "Versão 2027-01",
  );
});

test("prints the IBAN without a bank when the company names none", () => {
  const { bank, ...documents } = configuration.documents;
  void bank;
  const document = writeQuotationDocument({ ...input, configuration: { ...configuration, documents } });
  expect(document.payment.lines.at(-1)).toBe("Transferências bancárias para o IBAN PT50 0002 0123 1234 5678 9015 4.");
});

test("writes the quotation's number with its code when the configuration's numbering style says so", () => {
  const { numbering } = input.configuration.quotation;
  const document = writeQuotationDocument({
    ...input,
    configuration: {
      ...input.configuration,
      quotation: { ...input.configuration.quotation, numbering: { ...numbering, style: "code" } },
    },
  });
  expect(document.title).toBe("OR 2026/1");
});
