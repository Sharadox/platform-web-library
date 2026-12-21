import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";

/** A detail: a bold label and its value (empty values show nothing after the label). */
export interface DocumentField {
  label: string;
  value: string;
}

export interface DocumentFieldGridProperties {
  /** The left column's details, then the right's, row by row on alternating stripes. */
  left: readonly DocumentField[];
  right: readonly DocumentField[];
  look: DocumentLook;
}
