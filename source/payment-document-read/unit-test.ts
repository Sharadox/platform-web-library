import { afterAll, beforeAll, expect, test } from "vitest";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { cancelInvoice } from "@sharadox/invoice-web-library/invoice-cancel";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { refundPayment } from "@sharadox/payment-web-library/refund-create";
import { createMoney } from "@sharadox/money-web-library/money";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { issueMessageDocuments } from "@sharadox/platform-web-library/message-document-issue";
import { MESSAGE_ATTEMPTS, MessageWait } from "@sharadox/platform-web-library/message-wait";
import { readPaymentDocument } from "@sharadox/platform-web-library/payment-document-read";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { InvoicingProvider } from "@sharadox/invoice-web-library/invoicing-provider/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
});
afterAll(() => platform.close());

/** A job whose deposit is paid in full (its invoice-receipt planned), through a flow invoicing with `provider`. */
async function paidDeposit(provider: InvoicingProvider = platform.server.invoicingProvider) {
  const server = { ...platform.server, invoicingProvider: provider };
  const flow = createPlatformFlow(server, { send: async () => undefined });
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }], { flow });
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
  const received: PlatformMessage = {
    identifier: "payment-received",
    audience: "client",
    subjectId: payment.id,
    jobId: null,
  };
  return { server, flow, payment, received };
}

const waiting = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => (error instanceof MessageWait ? error.reason : error),
  );

test("attaches the payment's invoice-receipt once issued, and waits while it is a draft, but not past the last attempt", async () => {
  const { server, received } = await paidDeposit();
  expect(await waiting(readPaymentDocument(server, server.database, received, "pt"))).toBe("invoice-draft");
  expect(
    await readPaymentDocument(server, server.database, { ...received, attempt: MESSAGE_ATTEMPTS - 1 }, "pt"),
  ).toEqual([]);
  expect(await issueMessageDocuments(server, received)).toBe(1);
  const [attachment] = await readPaymentDocument(server, server.database, received, "pt");
  expect(attachment).toMatchObject({
    filename: expect.stringMatching(/^Fatura-Recibo FR M-\d+\.pdf$/),
    contentType: "application/pdf",
  });
  expect([...attachment!.content.slice(0, 4)]).toEqual([0x25, 0x50, 0x44, 0x46]);
  // In English, and again from the stored file.
  expect((await readPaymentDocument(server, server.database, received, "en"))[0]!.filename).toMatch(
    /^Invoice-Receipt /,
  );
});

test("attaches a refund's credit note, in the refund's email", async () => {
  const { server, flow, payment, received } = await paidDeposit();
  await issueMessageDocuments(server, received);
  await refundPayment(
    server.database,
    { paymentId: payment.id, amount: createMoney(1_000, "EUR"), reason: "A mais." },
    flow.options.payment,
  );
  const { id: refundId } = await server.database
    .selectFrom("refund")
    .select("id")
    .where("payment_id", "=", payment.id)
    .executeTakeFirstOrThrow();
  const refunded: PlatformMessage = { identifier: "refund-sent", audience: "client", subjectId: refundId, jobId: null };
  expect(await waiting(readPaymentDocument(server, server.database, refunded, "pt"))).toBe("invoice-draft");
  expect(await issueMessageDocuments(server, refunded)).toBe(1);
  expect((await readPaymentDocument(server, server.database, refunded, "pt"))[0]!.filename).toMatch(
    /^Nota de Crédito NC M-\d+\.pdf$/,
  );
});

test("waits while the provider makes the PDF or is out, and goes without one it can't give or a canceled document", async () => {
  const pending = createMemoryInvoicingProvider({ pdfPending: 1 });
  const slow = await paidDeposit(pending);
  await issueMessageDocuments(slow.server, slow.received);
  expect(await waiting(readPaymentDocument(slow.server, slow.server.database, slow.received, "pt"))).toBe(
    "pdf-pending",
  );
  pending.failNext("provider-unavailable");
  expect(await waiting(readPaymentDocument(slow.server, slow.server.database, slow.received, "pt"))).toBe(
    "provider-unavailable",
  );
  expect(await readPaymentDocument(slow.server, slow.server.database, slow.received, "pt")).toHaveLength(1);

  const blind = await paidDeposit(createMemoryInvoicingProvider({ capabilities: ["issue", "cancel"] }));
  await issueMessageDocuments(blind.server, blind.received);
  expect(await readPaymentDocument(blind.server, blind.server.database, blind.received, "pt")).toEqual([]);

  const canceled = await paidDeposit();
  await issueMessageDocuments(canceled.server, canceled.received);
  const { invoice_id: invoiceId } = await canceled.server.database
    .selectFrom("payment_invoice")
    .select("invoice_id")
    .where("payment_id", "=", canceled.payment.id)
    .executeTakeFirstOrThrow();
  await cancelInvoice(
    canceled.server.database,
    { invoiceId, reason: "Cliente errado." },
    canceled.flow.options.invoice,
  );
  expect(await readPaymentDocument(canceled.server, canceled.server.database, canceled.received, "pt")).toEqual([]);
});

test("attaches nothing to a payment of no invoice, and rethrows what isn't a refusal", async () => {
  const { server, flow } = platform;
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const payment = await recordPayment(
    server.database,
    { payerPartyId: job.clientPartyId, amount: createMoney(500, "EUR"), method: "cash", reference: "R-0" },
    flow.options.payment,
  );
  const message: PlatformMessage = {
    identifier: "payment-received",
    audience: "client",
    subjectId: payment.id,
    jobId: null,
  };
  expect(await readPaymentDocument(server, server.database, message, "pt")).toEqual([]);
  const broken = await paidDeposit();
  await issueMessageDocuments(broken.server, broken.received);
  const storage = broken.server.files.fileStorage;
  const fileStorage = Object.create(storage, {
    put: {
      value: async () => {
        throw new Error("storage down");
      },
    },
  }) as typeof storage;
  const failing = { ...broken.server, files: { ...broken.server.files, fileStorage } };
  await expect(readPaymentDocument(failing, failing.database, broken.received, "pt")).rejects.toThrow("storage down");
});
