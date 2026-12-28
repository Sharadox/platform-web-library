import { Text } from "@react-pdf/renderer";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfFooter } from "@sharadox/pdf-web-library/pdf-footer";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import { DocumentBar } from "@sharadox/platform-web-library/document-bar";
import { DocumentHeader } from "@sharadox/platform-web-library/document-header";
import { DocumentTable } from "@sharadox/platform-web-library/document-table";
import type { TermsDocumentProperties } from "@sharadox/platform-web-library/terms-document/type";

/**
 * A terms version's own PDF, in one language, in the company's look: the header, the title bar, a sentence per
 * striped row and the version. Its SHA-256 is the one each acceptance proves (work-web-library's `terms_version`).
 *
 * @example
 * const bytes = await renderPdf(<TermsDocument {...properties} />);
 */
export function TermsDocument({
  language,
  title,
  look,
  company,
  sentences,
  version,
  pageLabel,
}: TermsDocumentProperties) {
  return (
    <PdfDocument title={title} language={language} author={company.name}>
      <PdfPage fontFamily={look.fontFamily}>
        <PdfFooter text={company.footer} pageLabel={pageLabel} />
        <DocumentHeader {...company} />
        <DocumentBar title={title} look={look} />
        <DocumentTable
          columns={[{ key: "sentence", label: title }]}
          rows={sentences.map((sentence) => ({ values: { sentence } }))}
          look={look}
          header={false}
        />
        <Text style={{ fontSize: PDF_STYLE.fontSize.small, color: PDF_STYLE.color.label }}>{version}</Text>
      </PdfPage>
    </PdfDocument>
  );
}
