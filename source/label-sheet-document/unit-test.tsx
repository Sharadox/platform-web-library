import { expect, test } from "vitest";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { LabelSheetDocument } from "@sharadox/platform-web-library/label-sheet-document";

const labels = Array.from({ length: 25 }, (_, index) => ({
  address: `https://platform.example.com/s/7K3QD9X${index % 10}`,
  title: `EX-2027-${String(index).padStart(4, "0")}`,
  lines: ["Silva", "Sofa"],
  code: `7K3Q-D9X${index % 10}`,
}));

test("prints A4 sheets of 24 labels", async () => {
  const bytes = await renderPdf(
    <LabelSheetDocument title="Labels" language="en" labels={labels} format="sheet" look={readDocumentLook({})} />,
  );
  const pages = await readPdfText(bytes);
  expect(pages).toHaveLength(2);
  expect(pages[0]).toContain("EX-2027-0000");
  expect(pages[0]).toContain("EX-2027-0023");
  expect(pages[1]).toBe("EX-2027-0024\nSilva\nSofa\n7K3Q-D9X4");
});

test("prints one 62 × 29 mm label a page for a label printer", async () => {
  const bytes = await renderPdf(
    <LabelSheetDocument
      title="Labels"
      language="en"
      labels={labels.slice(0, 2)}
      format="printer"
      look={readDocumentLook({})}
    />,
  );
  expect(await readPdfText(bytes)).toEqual([
    "EX-2027-0000\nSilva\nSofa\n7K3Q-D9X0",
    "EX-2027-0001\nSilva\nSofa\n7K3Q-D9X1",
  ]);
  expect(new TextDecoder("latin1").decode(bytes)).toMatch(/\/MediaBox \[0 0 175\.74\d* 82\.20\d*\]/);
});
