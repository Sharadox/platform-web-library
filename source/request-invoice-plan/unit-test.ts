import { afterAll, beforeAll, expect, test } from "vitest";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { readInvoice } from "@sharadox/invoice-web-library/invoice-read";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { planRequestInvoice } from "@sharadox/platform-web-library/request-invoice-plan";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({
    now: () => new Date("2027-01-04T10:00:00Z"),
    configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, invoicing: { issueOn: "request" } },
  });
});
afterAll(() => test_.close());

test("plans the invoice of each request sent, for its amount, and none for a request of no job", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const [deposit] = await listJobPaymentRequests(database, job.jobId, options.payment);
  const [{ invoice_id }] = (await database
    .selectFrom("job_invoice")
    .select("invoice_id")
    .where("job_id", "=", job.jobId)
    .execute()) as [{ invoice_id: string }];
  const invoice = await readInvoice(database, invoice_id, "EUR");
  expect(invoice).toMatchObject({ kind: "invoice", customerPartyId: deposit!.request.payerPartyId });
  expect(invoice!.lines.map((line) => line.unitAmount.amount)).toEqual([5000]);
  const alone = await createPaymentRequest(
    database,
    { payerPartyId: job.clientPartyId, amount: { amount: 1000, currency: "EUR" }, dueDate: "2027-01-10" },
    options.payment,
  );
  expect(await planRequestInvoice(database, { paymentRequestId: alone.id }, test_.flow)).toBeNull();
});
