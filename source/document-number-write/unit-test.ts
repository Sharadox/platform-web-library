import { expect, test } from "vitest";
import {
  DOCUMENT_NUMBER_TYPES,
  writeDocumentFileName,
  writeDocumentNumber,
} from "@sharadox/platform-web-library/document-number-write";

test("a document's number after its full name, in the locale: the default style", () => {
  expect(writeDocumentNumber("quotation", "2027/1", "en")).toBe("Quotation 2027/1");
  expect(writeDocumentNumber("quotation", "2027/1", "pt")).toBe("Orçamento 2027/1");
  expect(writeDocumentNumber("payment-request", "2026/12", "en", "name")).toBe("Payment Request 2026/12");
  expect(writeDocumentNumber("payment-request", "2026/12", "pt-PT")).toBe("Pedido de Pagamento 2026/12");
});

test("the code style writes the document's code before its number, the same in every language", () => {
  expect(writeDocumentNumber("quotation", "2027/1", "en", "code")).toBe("OR 2027/1");
  expect(writeDocumentNumber("quotation", "2027/1", "pt", "code")).toBe("OR 2027/1");
  expect(writeDocumentNumber("payment-request", "2027/3", "pt", "code")).toBe("PP 2027/3");
});

test("every type has a code and a name in English and Portuguese", () => {
  for (const type of Object.values(DOCUMENT_NUMBER_TYPES)) {
    expect(type.code).toMatch(/^[A-Z]{2}$/);
    expect(type.name.en).not.toBe("");
    expect(type.name.pt).not.toBe("");
  }
});

test("a file name never holds a slash: the number's slash becomes a hyphen", () => {
  expect(writeDocumentFileName("quotation", "2027/1", "pt")).toBe("Orçamento 2027-1.pdf");
  expect(writeDocumentFileName("payment-request", "2027/1", "en", "code")).toBe("PP 2027-1.pdf");
});
