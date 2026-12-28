import type { DocumentNumberType, NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";

/**
 * Each document the platform numbers: its code (the Portuguese one where SAF-T has one: `OR` for a quotation) and its
 * full name in English and European Portuguese.
 */
export const DOCUMENT_NUMBER_TYPES: Readonly<
  Record<DocumentNumberType, { code: string; name: Readonly<Record<"en" | "pt", string>> }>
> = {
  quotation: { code: "OR", name: { en: "Quotation", pt: "Orçamento" } },
  "payment-request": { code: "PP", name: { en: "Payment Request", pt: "Pedido de Pagamento" } },
};

/**
 * A document's number as people read it: its full name in the language (`pt`, `pt-PT`, `en`…; English when the
 * platform hasn't it) and its number, or with `style` `code` its code and its number. The number itself
 * (`2027/1`) is stored without either, so each screen writes it in its reader's language.
 *
 * @example
 * writeDocumentNumber("quotation", "2027/1", "pt"); // "Orçamento 2027/1"
 * writeDocumentNumber("quotation", "2027/1", "en", "code"); // "OR 2027/1"
 */
export function writeDocumentNumber(
  type: DocumentNumberType,
  number: string,
  locale: string,
  style: NumberingStyle = "name",
): string {
  const { code, name } = DOCUMENT_NUMBER_TYPES[type];
  if (style === "code") return `${code} ${number}`;
  return `${locale.toLowerCase().startsWith("pt") ? name.pt : name.en} ${number}`;
}

/**
 * A document's PDF file name: its number as `writeDocumentNumber` writes it, the slash a hyphen (a file name holds no
 * slash), then `.pdf`.
 *
 * @example
 * writeDocumentFileName("quotation", "2027/1", "pt"); // "Orçamento 2027-1.pdf"
 */
export function writeDocumentFileName(
  type: DocumentNumberType,
  number: string,
  locale: string,
  style: NumberingStyle = "name",
): string {
  return `${writeDocumentNumber(type, number, locale, style).replaceAll("/", "-")}.pdf`;
}
