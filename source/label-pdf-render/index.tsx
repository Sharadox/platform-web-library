import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { readLabels } from "@sharadox/platform-web-library/label-list-read";
import { LabelSheetDocument } from "@sharadox/platform-web-library/label-sheet-document";
import type { LabelSheetFormat } from "@sharadox/platform-web-library/label-sheet-document/type";
import type { LabelSelection } from "@sharadox/platform-web-library/label-list-read/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { RenderedDocument } from "@sharadox/platform-web-library/rendered-document/type";

/**
 * The PDF of the labels of items and storage locations (`readLabels`), as A4 sheets of 24 or one 62 × 29 mm label a
 * page (`LabelSheetDocument`), in `locale` (the company's first language unless told). Printed when needed, never kept.
 *
 * @example
 * const { bytes } = await renderLabelPdf(server, { itemIds }, { format: "printer" });
 */
export async function renderLabelPdf(
  server: PlatformServer,
  selection: LabelSelection,
  { format, locale = server.configuration.company.locales[0]! }: { format: LabelSheetFormat; locale?: string },
): Promise<RenderedDocument> {
  const words = readDocumentWords(locale);
  const bytes = await renderPdf(
    <LabelSheetDocument
      title={words.labels}
      language={words.locale}
      labels={await readLabels(server, selection, locale)}
      format={format}
      look={readDocumentLook(server.configuration.documents.branding)}
    />,
  );
  return { bytes, locale, name: `${words.labels}.pdf` };
}
