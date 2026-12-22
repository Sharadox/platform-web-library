import type { DocumentLinkType } from "@sharadox/platform-web-library/document-link-create/type";

/** What a valid link opens. */
export interface DocumentLink {
  type: DocumentLinkType;
  subjectId: string;
  expiresAt: Date;
}
