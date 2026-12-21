import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";

/** A column: its key in the rows, its header, its share of the width (1 unless told) and its alignment. */
export interface DocumentTableColumn {
  key: string;
  label: string;
  width?: number;
  align?: "start" | "end";
}

/** A row's texts by column key; a `note` row (a discount, a material) is written smaller and gray. */
export interface DocumentTableRow {
  values: Readonly<Record<string, string>>;
  note?: boolean;
}

export interface DocumentTableProperties {
  columns: readonly DocumentTableColumn[];
  rows: readonly DocumentTableRow[];
  look: DocumentLook;
  /** Whether the header row shows (a list of sentences has none); shown unless told. */
  header?: boolean;
}
