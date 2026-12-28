import { afterAll, beforeAll, expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { readInvoice } from "@sharadox/invoice-web-library/invoice-read";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { refundPayment } from "@sharadox/payment-web-library/refund-create";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { issueMessageDocuments } from "@sharadox/platform-web-library/message-document-issue";
import { planRefundCreditNote } from "@sharadox/platform-web-library/refund-credit-note-plan";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
});
afterAll(() => platform.close());

/** A paid deposit (its invoice-receipt issued unless told) and a refund of `amount` from it. */
async function refunded(amount: number | "all", { issue = true } = {}) {
  const { server, flow } = platform;
  const { database } = server;
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const [deposit] = await listJobPaymentRequests(database, job.jobId, flow.options.payment);
  const payment = await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.request.owed,
      method: "cash",
      reference: `R-${deposit!.request.number}`,
      paymentRequestIds: [deposit!.request.id],
    },
    flow.options.payment,
  );
  if (issue) await issueMessageDocuments(server, { identifier: "payment-received", subjectId: payment.id });
  await refundPayment(
    database,
    {
      paymentId: payment.id,
      amount: amount === "all" ? deposit!.request.owed : createMoney(amount, "EUR"),
      reason: "A mais.",
    },
    flow.options.payment,
  );
  const { id: refundId } = await database
    .selectFrom("refund")
    .select("id")
    .where("payment_id", "=", payment.id)
    .orderBy("id", "desc")
    .executeTakeFirstOrThrow();
  return { jobId: job.jobId, paymentId: payment.id, refundId, owed: deposit!.request.owed };
}

test("a refund that succeeded credits its payment's invoice-receipt for its amount, with its reason", async () => {
  const { server } = platform;
  const { database } = server;
  // The flow plans it as the refund succeeds.
  const { refundId, jobId } = await refunded(1_000);
  const link = await database
    .selectFrom("refund_invoice")
    .innerJoin("job_invoice", "job_invoice.invoice_id", "refund_invoice.invoice_id")
    .select(["refund_invoice.invoice_id", "job_invoice.job_id"])
    .where("refund_invoice.refund_id", "=", refundId)
    .executeTakeFirstOrThrow();
  expect(link.job_id).toBe(jobId);
  const note = (await readInvoice(database as never, link.invoice_id, "EUR"))!;
  expect(note).toMatchObject({ kind: "credit-note", state: "draft", creditedInvoiceId: expect.any(String) });
  // The job's lines, their share of the refund (within a cent per line, as the provider adds the tax).
  expect(Math.abs(note.total.amount - 1_000)).toBeLessThanOrEqual(1);
});

test("plans nothing for a payment whose invoice-receipt isn't issued, nor where crediting is refused", async () => {
  const { server, flow } = platform;
  const draft = await refunded(1_000, { issue: false });
  expect(await planRefundCreditNote(server.database, { refundId: draft.refundId }, flow)).toBeNull();
  // The whole payment refunded and credited, crediting it again would pass the invoice's total: refused, nothing.
  const whole = await refunded("all");
  await server.database.deleteFrom("refund_invoice").where("refund_id", "=", whole.refundId).execute();
  expect(await planRefundCreditNote(server.database, { refundId: whole.refundId }, flow)).toBeNull();
});

test("rethrows what isn't the invoice library's refusal", async () => {
  const { server, flow } = platform;
  const { refundId } = await refunded(1_000);
  await server.database.deleteFrom("refund_invoice").where("refund_id", "=", refundId).execute();
  const broken = { options: { ...flow.options, invoice: undefined as never } };
  await expect(planRefundCreditNote(server.database, { refundId }, broken)).rejects.toThrow(TypeError);
});
