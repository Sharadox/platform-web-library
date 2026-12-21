import type { PdfTotalRow } from "@sharadox/pdf-web-library/pdf-totals/type";
import type { DocumentCompany } from "@sharadox/platform-web-library/document-company-write/type";
import type { DocumentField } from "@sharadox/platform-web-library/document-field-grid/type";
import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";
import type { DocumentTableColumn, DocumentTableRow } from "@sharadox/platform-web-library/document-table/type";

/** Everything a payment request's PDF prints, already written in the payer's language. */
export interface PaymentRequestDocumentProperties {
  language: string;
  /** "Payment Request · 2027-0001". */
  title: string;
  look: DocumentLook;
  company: DocumentCompany;
  /** The payer block, with the request's date and due date. */
  client: { left: readonly DocumentField[]; right: readonly DocumentField[] };
  columns: readonly DocumentTableColumn[];
  /** What it is for, and its amount. */
  rows: readonly DocumentTableRow[];
  /** The amount, what is already paid, what is owed. */
  totals: readonly PdfTotalRow[];
  /** Where transfers go and the reference to give. */
  payment: { title: string; lines: readonly string[] };
  /** The address to pay online, printed with its QR code. */
  online: { text: string; address: string };
  pageLabel: (page: number, total: number) => string;
}
