import { expect, test } from "vitest";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { DocumentTable } from "@sharadox/platform-web-library/document-table";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";

test("writes the header over its rows, notes and missing values included", async () => {
  const bytes = await renderPdf(
    <PdfDocument title="Table" language="en">
      <PdfPage>
        <DocumentTable
          columns={[
            { key: "item", label: "Item", width: 4 },
            { key: "total", label: "Total", align: "end" },
          ]}
          rows={[
            { values: { item: "Sofa", total: "850,00 €" } },
            { values: { item: "Discount", total: "-50,00 €" }, note: true },
            { values: { item: "Cushion" } },
          ]}
          look={readDocumentLook({})}
        />
      </PdfPage>
    </PdfDocument>,
  );
  expect(await readPdfText(bytes)).toEqual(["Item Total\nSofa 850,00 €\nDiscount -50,00 €\nCushion"]);
});

test("leaves the header out when told", async () => {
  const bytes = await renderPdf(
    <PdfDocument title="List" language="en">
      <PdfPage>
        <DocumentTable
          columns={[{ key: "sentence", label: "Sentence" }]}
          rows={[{ values: { sentence: "One." } }, { values: { sentence: "Two." } }]}
          look={readDocumentLook({})}
          header={false}
        />
      </PdfPage>
    </PdfDocument>,
  );
  expect(await readPdfText(bytes)).toEqual(["One.\nTwo."]);
});
