import { expect, test } from "vitest";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { DocumentHeader } from "@sharadox/platform-web-library/document-header";
import { TEST_DOCUMENT_LOGO } from "@sharadox/platform-web-library/test-document-logo";

const lines = [
  { label: "Website", value: "example.com" },
  { label: "NIPC", value: "501964843" },
];

test("writes the company block beside the logo, or beside the name without one", async () => {
  const bytes = await renderPdf(
    <PdfDocument title="Header" language="en">
      <PdfPage>
        <DocumentHeader logo={TEST_DOCUMENT_LOGO} name="Example Workshop" lines={lines} />
      </PdfPage>
      <PdfPage>
        <DocumentHeader name="Example Workshop" lines={lines} />
      </PdfPage>
    </PdfDocument>,
  );
  expect(new TextDecoder("latin1").decode(bytes)).toContain("/Subtype /Image");
  expect(await readPdfText(bytes)).toEqual([
    "Website · example.com\nNIPC · 501964843",
    "Website · example.com\nExample Workshop\nNIPC · 501964843",
  ]);
});
