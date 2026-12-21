import { Text } from "@react-pdf/renderer";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfFooter } from "@sharadox/pdf-web-library/pdf-footer";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { PdfTotals } from "@sharadox/pdf-web-library/pdf-totals";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import { DocumentBar } from "@sharadox/platform-web-library/document-bar";
import { DocumentFieldGrid } from "@sharadox/platform-web-library/document-field-grid";
import { DocumentPayment } from "@sharadox/platform-web-library/document-payment";
import { DocumentHeader } from "@sharadox/platform-web-library/document-header";
import { DocumentTable } from "@sharadox/platform-web-library/document-table";
import type { QuotationDocumentProperties } from "@sharadox/platform-web-library/quotation-document/type";

/**
 * A quotation's PDF in the company's look: the header (logo, company block), the title bar, the client block on
 * stripes, the lines (each item with its type, its discounts and materials), the totals with tax per rate, the
 * payment schedule and the transfer details beside the QR code to view and accept online; then, on a page of their
 * own, the terms with their version and SHA-256. The legal footer and page numbers on every page.
 *
 * @example
 * const bytes = await renderPdf(<QuotationDocument {...writeQuotationDocument(input)} />);
 */
export function QuotationDocument(properties: QuotationDocumentProperties) {
  const { language, title, look, company, client, columns, rows, totals, payment, online, terms, pageLabel } =
    properties;
  const footer = <PdfFooter text={company.footer} pageLabel={pageLabel} />;
  return (
    <PdfDocument title={title} language={language} author={company.name}>
      <PdfPage fontFamily={look.fontFamily}>
        {footer}
        <DocumentHeader {...company} />
        <DocumentBar title={title} look={look} />
        <DocumentFieldGrid {...client} look={look} />
        <DocumentTable columns={columns} rows={rows} look={look} />
        <PdfTotals rows={totals} />
        <DocumentPayment {...payment} online={online} />
      </PdfPage>
      <PdfPage fontFamily={look.fontFamily}>
        {footer}
        <DocumentBar title={terms.title} look={look} />
        <DocumentTable
          columns={[{ key: "sentence", label: "" }]}
          rows={terms.sentences.map((sentence) => ({ values: { sentence } }))}
          look={look}
          header={false}
        />
        <Text style={{ fontSize: PDF_STYLE.fontSize.small, color: PDF_STYLE.color.label }}>{terms.version}</Text>
      </PdfPage>
    </PdfDocument>
  );
}
