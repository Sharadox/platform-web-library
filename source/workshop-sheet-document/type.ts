import type { DocumentCompany } from "@sharadox/platform-web-library/document-company-write/type";
import type { DocumentField } from "@sharadox/platform-web-library/document-field-grid/type";
import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";
import type { DocumentTableColumn, DocumentTableRow } from "@sharadox/platform-web-library/document-table/type";

/** Everything a job's workshop sheet prints, already written in the company's language. */
export interface WorkshopSheetDocumentProperties {
  language: string;
  /** "Workshop Sheet · EX-2027-0001". */
  title: string;
  look: DocumentLook;
  company: DocumentCompany;
  /** The job: its client and title on the left; its start, deadline and date printed on the right. */
  job: { left: readonly DocumentField[]; right: readonly DocumentField[] };
  columns: readonly DocumentTableColumn[];
  /** Each item, then its tasks with their materials and a box to tick (notes). */
  rows: readonly DocumentTableRow[];
  pageLabel: (page: number, total: number) => string;
}
