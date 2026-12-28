import { afterAll, beforeAll, expect, test } from "vitest";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { createRecordedInvoicingProvider } from "@sharadox/invoice-web-library/recorded-provider";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { issueMessageDocuments } from "@sharadox/platform-web-library/message-document-issue";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { InvoicingProvider } from "@sharadox/invoice-web-library/invoicing-provider/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
});
afterAll(() => platform.close());

/** A paid deposit's payment, its invoice-receipt planned with the platform's own provider. */
async function paidDeposit() {
  const { server, flow } = platform;
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const [deposit] = await listJobPaymentRequests(server.database, job.jobId, flow.options.payment);
  const payment = await recordPayment(
    server.database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.request.owed,
      method: "cash",
      reference: `R-${deposit!.request.number}`,
      paymentRequestIds: [deposit!.request.id],
    },
    flow.options.payment,
  );
  return { identifier: "payment-received" as const, subjectId: payment.id };
}

const on = (invoicingProvider: InvoicingProvider) => ({ ...platform.server, invoicingProvider });

test("issues a payment's draft invoice-receipt once, and nothing for other messages", async () => {
  const received = await paidDeposit();
  expect(await issueMessageDocuments(platform.server, { identifier: "job-ready", subjectId: received.subjectId })).toBe(
    0,
  );
  expect(
    await issueMessageDocuments(platform.server, { identifier: "refund-sent", subjectId: received.subjectId }),
  ).toBe(0);
  expect(await issueMessageDocuments(platform.server, received)).toBe(1);
  expect(await issueMessageDocuments(platform.server, received)).toBe(0);
});

test("leaves the draft when the provider fails or isn't its own, and rethrows what isn't a refusal", async () => {
  const received = await paidDeposit();
  const failing = createMemoryInvoicingProvider();
  failing.failNext("provider-unavailable");
  expect(await issueMessageDocuments(on(failing), received)).toBe(0);
  // A provider that can't issue (records-only) tries nothing: Finance records the document made elsewhere.
  expect(await issueMessageDocuments(on(createRecordedInvoicingProvider()), received)).toBe(0);
  // Another provider that issues isn't this draft's to issue (`provider-other`).
  const other = Object.create(createMemoryInvoicingProvider(), {
    identifier: { value: "invoice-express" },
  }) as InvoicingProvider;
  expect(await issueMessageDocuments(on(other), received)).toBe(0);
  const broken = Object.create(createMemoryInvoicingProvider(), {
    issueInvoiceReceipt: {
      value: async () => {
        throw new Error("broken");
      },
    },
  }) as InvoicingProvider;
  await expect(issueMessageDocuments(on(broken), received)).rejects.toThrow("broken");
  expect(await issueMessageDocuments(platform.server, received)).toBe(1);
});
