import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";

/** One label: the address its QR code opens, its title in bold, its lines, and its code as typed (`7K3Q-D9XA`). */
export interface LabelSheetLabel {
  address: string;
  title: string;
  lines: readonly string[];
  code: string;
}

/**
 * How labels are printed: `printer`, one 62 × 29 mm label a page for a label printer; `sheet`, A4 sheets of 24
 * (3 × 8 labels of 70 × 37 mm).
 */
export type LabelSheetFormat = "printer" | "sheet";

export interface LabelSheetDocumentProperties {
  /** The document's title and language. */
  title: string;
  language: string;
  labels: readonly LabelSheetLabel[];
  format: LabelSheetFormat;
  look: DocumentLook;
}
