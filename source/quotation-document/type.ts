import type { PdfTotalRow } from "@sharadox/pdf-web-library/pdf-totals/type";
import type { DocumentCompany } from "@sharadox/platform-web-library/document-company-write/type";
import type { DocumentField } from "@sharadox/platform-web-library/document-field-grid/type";
import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";
import type { DocumentTableColumn, DocumentTableRow } from "@sharadox/platform-web-library/document-table/type";

/** The terms on a quotation's second page: their sentences, and their version with the SHA-256 the acceptance proves. */
export interface QuotationDocumentTerms {
  title: string;
  sentences: readonly string[];
  version: string;
}

/** Everything a quotation's PDF prints, already written in the client's language. */
export interface QuotationDocumentProperties {
  /** The document's language tag (`pt-PT`). */
  language: string;
  /** "Quotation · LPD-2027-0001". */
  title: string;
  look: DocumentLook;
  company: DocumentCompany;
  /** The client block: Name, Email, Address on the left; Date, Valid Until, Phone, NIF on the right. */
  client: { left: readonly DocumentField[]; right: readonly DocumentField[] };
  columns: readonly DocumentTableColumn[];
  rows: readonly DocumentTableRow[];
  totals: readonly PdfTotalRow[];
  /** The payment schedule's lines and where transfers go. */
  payment: { title: string; lines: readonly string[] };
  /** The address to view and accept it online, printed with its QR code. */
  online: { text: string; address: string };
  terms: QuotationDocumentTerms;
  pageLabel: (page: number, total: number) => string;
}
