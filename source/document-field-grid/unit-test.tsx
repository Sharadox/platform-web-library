import { expect, test } from "vitest";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { DocumentFieldGrid } from "@sharadox/platform-web-library/document-field-grid";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";

test("writes two columns row by row, the shorter one leaving its rows empty", async () => {
  const bytes = await renderPdf(
    <PdfDocument title="Fields" language="en">
      <PdfPage>
        <DocumentFieldGrid
          left={[
            { label: "Name", value: "Ana Silva" },
            { label: "Email", value: "ana@example.com" },
          ]}
          right={[{ label: "Date", value: "21/12/2026" }]}
          look={readDocumentLook({})}
        />
      </PdfPage>
    </PdfDocument>,
  );
  expect(await readPdfText(bytes)).toEqual(["Name · Ana Silva Date · 21/12/2026\nEmail · ana@example.com"]);
});
