import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfFooter } from "@sharadox/pdf-web-library/pdf-footer";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { DocumentBar } from "@sharadox/platform-web-library/document-bar";
import { DocumentFieldGrid } from "@sharadox/platform-web-library/document-field-grid";
import { DocumentHeader } from "@sharadox/platform-web-library/document-header";
import { DocumentTable } from "@sharadox/platform-web-library/document-table";
import type { WorkshopSheetDocumentProperties } from "@sharadox/platform-web-library/workshop-sheet-document/type";

/**
 * A job's workshop sheet, to print and keep with the pieces: the header, the title bar, the job block, then each item
 * (its quantity and where it is stored) followed by its tasks in order, each with its materials and its Done column
 * to tick by hand. Never shows prices.
 *
 * @example
 * const bytes = await renderPdf(<WorkshopSheetDocument {...properties} />);
 */
export function WorkshopSheetDocument(properties: WorkshopSheetDocumentProperties) {
  const { language, title, look, company, job, columns, rows, pageLabel } = properties;
  return (
    <PdfDocument title={title} language={language} author={company.name}>
      <PdfPage fontFamily={look.fontFamily}>
        <PdfFooter text={company.footer} pageLabel={pageLabel} />
        <DocumentHeader {...company} />
        <DocumentBar title={title} look={look} />
        <DocumentFieldGrid {...job} look={look} />
        <DocumentTable columns={columns} rows={rows} look={look} />
      </PdfPage>
    </PdfDocument>
  );
}
