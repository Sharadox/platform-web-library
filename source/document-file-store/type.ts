/** A document to keep: its file's thing (`quotation`, `payment-request`, `terms`…), its bytes, and its row's links. */
export interface DocumentFileInput {
  thing: string;
  bytes: Uint8Array;
  /** The name it is downloaded with (`Quotation Q-2027-0001.pdf`). */
  name: string;
  contentType?: string;
}

/** A stored document: its file's id and its SHA-256. */
export interface StoredDocumentFile {
  fileId: string;
  sha256: string;
}
