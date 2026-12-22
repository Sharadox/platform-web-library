import type { FileTypeIdentifier } from "@sharadox/file-web-library/file-type/type";

/** What a platform file belongs to. */
export type FileThing =
  "job" | "item" | "task" | "approval" | "supplier-order" | "party" | "invoice" | "commission-payout";

/** A thing files belong to: its link table and column (none for documents taken by id), its objects' key, its types. */
export interface FileThingDefinition {
  table?: "file_job" | "file_item" | "file_task" | "file_approval" | "file_supplier_order" | "file_party";
  column?: "job_id" | "item_id" | "task_id" | "approval_id" | "supplier_order_id" | "party_id";
  key: string;
  types: readonly FileTypeIdentifier[];
}

/** What one file belongs to, and whether only staff see it. */
export interface FileUse {
  thing: FileThing;
  /** The thing's id; null for a document another operation takes by id (an invoice's, a payout's). */
  thingId: string | null;
  staffOnly: boolean;
}
