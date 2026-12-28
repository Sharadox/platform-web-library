import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfFooter } from "@sharadox/pdf-web-library/pdf-footer";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { PdfTotals } from "@sharadox/pdf-web-library/pdf-totals";
import { DocumentBar } from "@sharadox/platform-web-library/document-bar";
import { DocumentFieldGrid } from "@sharadox/platform-web-library/document-field-grid";
import { DocumentHeader } from "@sharadox/platform-web-library/document-header";
import { DocumentPayment } from "@sharadox/platform-web-library/document-payment";
import { DocumentTable } from "@sharadox/platform-web-library/document-table";
import type { PaymentRequestDocumentProperties } from "@sharadox/platform-web-library/payment-request-document/type";

/**
 * A payment request's PDF in the company's look, as its quotation: the header, the title bar, the payer block with
 * the date and due date, what it is for, the amount with what is paid and owed, then where transfers go and the
 * reference beside the QR code to pay online. The legal footer and page numbers on every page.
 *
 * @example
 * const bytes = await renderPdf(<PaymentRequestDocument {...writePaymentRequestDocument(input)} />);
 */
export function PaymentRequestDocument(properties: PaymentRequestDocumentProperties) {
  const { language, title, look, company, client, columns, rows, totals, payment, online, pageLabel } = properties;
  return (
    <PdfDocument title={title} language={language} author={company.name}>
      <PdfPage fontFamily={look.fontFamily}>
        <PdfFooter text={company.footer} pageLabel={pageLabel} />
        <DocumentHeader {...company} />
        <DocumentBar title={title} look={look} />
        <DocumentFieldGrid {...client} look={look} />
        <DocumentTable columns={columns} rows={rows} look={look} />
        <PdfTotals rows={totals} />
        <DocumentPayment {...payment} online={online} />
      </PdfPage>
    </PdfDocument>
  );
}
