import { expect, test } from "vitest";
import { PLATFORM_DOCUMENT_WORDS, readDocumentWords } from "@sharadox/platform-web-library/document-words";

test("reads a language's words by its tag, English otherwise", () => {
  expect(readDocumentWords("pt-PT").quotation).toBe("Orçamento");
  expect(readDocumentWords("pt").quotation).toBe("Orçamento");
  expect(readDocumentWords("en").quotation).toBe("Quotation");
  expect(readDocumentWords("fr").quotation).toBe("Quotation");
});

test("writes the words that take values in each language", () => {
  const { en, pt } = PLATFORM_DOCUMENT_WORDS;
  expect([en.tax("23%"), pt.tax("23%")]).toEqual(["VAT (23%)", "IVA (23%)"]);
  expect([en.page(1, 2), pt.page(1, 2)]).toEqual(["Page 1 of 2", "Página 1 de 2"]);
  expect(pt.transfer("PT50 1")).toBe("Transferências bancárias para o IBAN PT50 1.");
  expect(en.transfer("PT50 1")).toBe("Bank transfers to IBAN PT50 1.");
  expect(en.termsVersion("2027-01", "ab")).toBe("Version 2027-01 · SHA-256 ab");
  expect(pt.termsVersion("2027-01", "ab")).toBe("Versão 2027-01 · SHA-256 ab");
  expect([en.version("2027-01"), pt.version("2027-01")]).toEqual(["Version 2027-01", "Versão 2027-01"]);
});
