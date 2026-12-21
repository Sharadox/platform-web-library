import type { DocumentCompany } from "@sharadox/platform-web-library/document-company-write/type";
import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";

/** Everything a terms PDF prints, already written in its language. */
export interface TermsDocumentProperties {
  language: string;
  /** "Terms & Conditions". */
  title: string;
  look: DocumentLook;
  company: DocumentCompany;
  sentences: readonly string[];
  /** "Version 2027-01". */
  version: string;
  pageLabel: (page: number, total: number) => string;
}
