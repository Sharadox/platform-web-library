import { Page, Text, View } from "@react-pdf/renderer";
import { createQrCodeMatrix } from "@sharadox/qr-code-web-library/qr-code-matrix";
import { drawQrCodePath } from "@sharadox/qr-code-web-library/qr-code-path";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfQrCode } from "@sharadox/pdf-web-library/pdf-qr-code";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import type {
  LabelSheetDocumentProperties,
  LabelSheetLabel,
} from "@sharadox/platform-web-library/label-sheet-document/type";

/** Millimeters in points. */
const millimeters = (value: number) => (value * 72) / 25.4;

/** A 62 × 29 mm label (the label printer's roll). */
const PRINTER = { width: millimeters(62), height: millimeters(29) };
/** An A4 sheet's label: 3 across, 8 down. */
const SHEET = { width: millimeters(70), height: millimeters(37), columns: 3, rows: 8 };

/** One label: the QR code on the left, the title, lines and code on the right. */
function Label({ label, width, height }: { label: LabelSheetLabel; width: number; height: number }) {
  const padding = PDF_STYLE.space.small;
  const code = height - padding * 2;
  return (
    <View style={{ width, height, padding, flexDirection: "row", gap: padding, alignItems: "center" }}>
      <PdfQrCode drawing={drawQrCodePath(createQrCodeMatrix(label.address), 2)} width={code} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: PDF_STYLE.fontSize.heading, fontWeight: 700 }}>{label.title}</Text>
        {label.lines.map((line, index) => (
          <Text key={index} style={{ fontSize: PDF_STYLE.fontSize.small }}>
            {line}
          </Text>
        ))}
        <Text style={{ fontSize: PDF_STYLE.fontSize.small, color: PDF_STYLE.color.label }}>{label.code}</Text>
      </View>
    </View>
  );
}

/**
 * Labels to print and stick on items and storage locations: each a QR code opening its address (the platform's
 * `/s/<code>`, which a phone's camera or the Scan page opens), its title (a job number, a location code), a few lines
 * and the code to type when the camera can't. `printer` gives one label a page, 62 × 29 mm; `sheet` gives A4 pages
 * of 24 labels, 70 × 37 mm, without margins.
 *
 * @example
 * const bytes = await renderPdf(<LabelSheetDocument title="Labels" language="pt-PT" labels={labels} format="sheet" look={look} />);
 */
export function LabelSheetDocument({ title, language, labels, format, look }: LabelSheetDocumentProperties) {
  const style = { fontFamily: look.fontFamily, color: PDF_STYLE.color.text };
  if (format === "printer")
    return (
      <PdfDocument title={title} language={language}>
        {labels.map((label, index) => (
          <Page key={index} size={[PRINTER.width, PRINTER.height]} style={style}>
            <Label label={label} {...PRINTER} />
          </Page>
        ))}
      </PdfDocument>
    );
  const perPage = SHEET.columns * SHEET.rows;
  const pages = Array.from({ length: Math.ceil(labels.length / perPage) }, (_, page) =>
    labels.slice(page * perPage, (page + 1) * perPage),
  );
  return (
    <PdfDocument title={title} language={language}>
      {pages.map((page, index) => (
        <Page key={index} size="A4" style={{ ...style, flexDirection: "row", flexWrap: "wrap" }}>
          {page.map((label, position) => (
            <Label key={position} label={label} width={SHEET.width} height={SHEET.height} />
          ))}
        </Page>
      ))}
    </PdfDocument>
  );
}
