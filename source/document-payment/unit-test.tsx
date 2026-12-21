import { expect, test } from "vitest";
import { PdfDocument } from "@sharadox/pdf-web-library/pdf-document";
import { PdfPage } from "@sharadox/pdf-web-library/pdf-page";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { DocumentPayment } from "@sharadox/platform-web-library/document-payment";

test("writes how to pay beside the online address's QR code", async () => {
  const bytes = await renderPdf(
    <PdfDocument title="Payment" language="en">
      <PdfPage>
        <DocumentPayment
          title="Payment"
          lines={["50% · On Acceptance"]}
          online={{ text: "Pay online:", address: "https://platform.example.com/en/payment-request/1" }}
        />
      </PdfPage>
    </PdfDocument>,
  );
  expect(await readPdfText(bytes)).toEqual([
    "Payment\n50% · On Acceptance\nPay online:\nhttps://platform.example.com/en/payment-request/1",
  ]);
  expect(new TextDecoder("latin1").decode(bytes)).toContain("/Type /Page");
});
