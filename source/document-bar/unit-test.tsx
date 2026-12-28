import { expect, test } from "vitest";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { DocumentBar } from "@sharadox/platform-web-library/document-bar";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";

test("writes its title on a bar", async () => {
  const bytes = await renderPdf(
    <PdfDocument title="Bar" language="en">
      <PdfPage>
        <DocumentBar title="Quotation · 53" look={readDocumentLook({ barColor: "#123456" })} />
      </PdfPage>
    </PdfDocument>,
  );
  expect(await readPdfText(bytes)).toEqual(["Quotation · 53"]);
});
