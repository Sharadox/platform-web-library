import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { readInvoice } from "@sharadox/invoice-web-library/invoice-read";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { planPaymentInvoices } from "@sharadox/platform-web-library/payment-invoice-plan";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

const euro = (amount: number) => ({ amount, currency: "EUR" });

test("plans an invoice-receipt per payment of a paid request, with the job's lines in proportion, once", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [
    { itemType: "curtain", quantity: 1, unitAmount: 30_000 },
    { itemType: "cushion", quantity: 1, unitAmount: 10_000 },
  ]);
  const [deposit] = await listJobPaymentRequests(database, job.jobId, options.payment);
  const paymentRequestId = deposit!.request.id;
  for (const [reference, amount] of [
    ["R-1", 5000],
    ["R-2", 15_000],
  ] as const)
    await recordPayment(
      database,
      {
        payerPartyId: job.clientPartyId,
        amount: euro(amount),
        method: "cash",
        reference,
        allocations: [{ paymentRequestId, amount: euro(amount) }],
      },
      options.payment,
    );
  const invoices = await database
    .selectFrom("job_invoice")
    .innerJoin("payment_invoice", "payment_invoice.invoice_id", "job_invoice.invoice_id")
    .select(["job_invoice.invoice_id", "payment_invoice.payment_id"])
    .where("job_invoice.job_id", "=", job.jobId)
    .execute();
  expect(invoices).toHaveLength(2);
  const invoice = await readInvoice(database, invoices[0]!.invoice_id, "EUR");
  expect(invoice).toMatchObject({ kind: "invoice-receipt", state: "draft", customerPartyId: job.clientPartyId });
  expect(invoice!.lines.map((line) => line.unitAmount.amount)).toEqual([3750, 1250]);
  expect(await planPaymentInvoices(database, { paymentRequestId }, test_.flow)).toEqual([]);
});

test("plans nothing for a request of no job, unpaid, or a job left without lines", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const alone = await createPaymentRequest(
    database,
    { payerPartyId: job.clientPartyId, amount: euro(1000), dueDate: "2027-01-10" },
    options.payment,
  );
  expect(await planPaymentInvoices(database, { paymentRequestId: alone.id }, test_.flow)).toEqual([]);
  const [, remaining] = await listJobPaymentRequests(database, job.jobId, options.payment);
  expect(await planPaymentInvoices(database, { paymentRequestId: remaining!.request.id }, test_.flow)).toEqual([]);
  await database.insertInto("item_canceled").values({ item_id: job.itemIds[0]! }).execute();
  await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: euro(5000),
      method: "cash",
      reference: "R-3",
      allocations: [{ paymentRequestId: remaining!.request.id, amount: euro(5000) }],
    },
    options.payment,
  );
  expect(
    await database.selectFrom("job_invoice").select("invoice_id").where("job_id", "=", job.jobId).execute(),
  ).toEqual([]);
});
