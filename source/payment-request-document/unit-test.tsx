import { expect, test } from "vitest";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { PaymentRequestDocument } from "@sharadox/platform-web-library/payment-request-document";
import { writePaymentRequestDocument } from "@sharadox/platform-web-library/payment-request-document-write";
import { TEST_CLIENT, TEST_PAYMENT_REQUEST } from "@sharadox/platform-web-library/test-document-fixture";

test("prints what is asked, by when, and how to pay, on one page", async () => {
  const properties = writePaymentRequestDocument({
    request: TEST_PAYMENT_REQUEST,
    payer: TEST_CLIENT,
    job: { number: "EX-2026-0001", title: "Living Room" },
    moment: "acceptance",
    configuration: EXAMPLE_PLATFORM_CONFIGURATION,
    locale: "en",
    siteAddress: "https://platform.example.com",
  });
  const pages = (await readPdfText(await renderPdf(<PaymentRequestDocument {...properties} />))).map((page) =>
    page.replaceAll("\u00a0", " "),
  );
  expect(pages).toHaveLength(1);
  for (const text of [
    "Payment Request · 2026-0007",
    "Due Date · 28/12/2026",
    "Job EX-2026-0001 · Living Room · 50% · On Acceptance €451.25",
    "To Pay €351.25",
    "Bank transfers to IBAN PT50 0002 0123 1234 5678 9015 4.",
    "Reference · 2026-0007",
    "https://platform.example.com/en/payment-request/01940000-0000-7000-8000-000000000010",
    "Page 1 of 1",
  ])
    expect(pages[0]).toContain(text);
});
