import { expect, test } from "vitest";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { QuotationDocument } from "@sharadox/platform-web-library/quotation-document";
import { writeQuotationDocument } from "@sharadox/platform-web-library/quotation-document-write";
import { TEST_CLIENT, TEST_QUOTATION } from "@sharadox/platform-web-library/test-document-fixture";
import { TEST_DOCUMENT_LOGO } from "@sharadox/platform-web-library/test-document-logo";

const configuration = {
  ...EXAMPLE_PLATFORM_CONFIGURATION,
  documents: { ...EXAMPLE_PLATFORM_CONFIGURATION.documents, branding: { logo: TEST_DOCUMENT_LOGO } },
};

test("prints the quotation on its first page and the terms with their version on the second", async () => {
  const properties = writeQuotationDocument({
    quotation: TEST_QUOTATION,
    client: TEST_CLIENT,
    configuration,
    locale: "pt",
    siteAddress: "https://platform.example.com",
    steps: configuration.paymentSchedule,
    itemTypes: new Map(),
    materials: new Map(),
    terms: {
      sentences: configuration.documents.terms.texts.pt!,
      version: "2026-12-placeholder",
      sha256: "a".repeat(64),
    },
  });
  const bytes = await renderPdf(<QuotationDocument {...properties} />);
  const [first, second, ...rest] = (await readPdfText(bytes)).map((page) => page.replaceAll("\u00a0", " "));
  expect(rest).toEqual([]);
  for (const text of [
    "Orçamento · Q-2026-0001",
    "Nome · Ana Silva",
    "Sofa, three seats 1 800,00 € 800,00 €",
    "Desconto · Opening offer -50,00 €",
    "Total + IVA 902,50 €",
    "50% · Na Aceitação · 451,25 €",
    "https://platform.example.com/pt/quotation/01940000-0000-7000-8000-000000000001",
    "Página 1 de 2",
  ])
    expect(first).toContain(text);
  expect(second).toContain("Termos e Condições");
  expect(second).toContain("O orçamento é válido por um período de 30 dias a contar da data de emissão.");
  expect(second).toContain(`Versão 2026-12-placeholder · SHA-256 ${"a".repeat(64)}`);
  expect(second).toContain("Página 2 de 2");
});
