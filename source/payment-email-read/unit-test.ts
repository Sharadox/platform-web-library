import { afterAll, beforeAll, expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { refundPayment } from "@sharadox/payment-web-library/refund-create";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { issueMessageDocuments } from "@sharadox/platform-web-library/message-document-issue";
import { readPaymentEmail } from "@sharadox/platform-web-library/payment-email-read";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
});
afterAll(() => platform.close());

const message = (identifier: "payment-received" | "refund-sent", subjectId: string) => ({
  identifier,
  audience: "client" as const,
  subjectId,
  jobId: null,
});

test("thanks for a payment and tells of a refund, with the request's number, leading to the client's work", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const [deposit] = await listJobPaymentRequests(database, job.jobId, flow.options.payment);
  const payment = await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: createMoney(6000, "EUR"),
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!.request.id],
    },
    flow.options.payment,
  );
  await issueMessageDocuments(server, message("payment-received", payment.id));
  expect(await readPaymentEmail(server, database, message("payment-received", payment.id))).toEqual({
    identifier: "payment-received",
    partyId: job.clientPartyId,
    locale: "pt",
    values: { amount: "60,00\u00a0€", number: deposit!.request.number },
    page: { path: "work" },
    attachments: [expect.objectContaining({ filename: expect.stringMatching(/^Fatura-Recibo /) })],
  });
  await refundPayment(
    database,
    { paymentId: payment.id, amount: createMoney(1000, "EUR"), reason: "A mais." },
    flow.options.payment,
  );
  const { id: refundId } = await database
    .selectFrom("refund")
    .select("id")
    .where("payment_id", "=", payment.id)
    .executeTakeFirstOrThrow();
  await issueMessageDocuments(server, message("refund-sent", refundId));
  expect(await readPaymentEmail(server, database, message("refund-sent", refundId))).toMatchObject({
    identifier: "refund-sent",
    values: { amount: "10,00\u00a0€", number: deposit!.request.number },
    attachments: [expect.objectContaining({ filename: expect.stringMatching(/^Nota de Crédito /) })],
  });
});

test("writes no number for a payment of no request, and nothing for an unknown one", async () => {
  const { server, flow } = platform;
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const payment = await recordPayment(
    server.database,
    { payerPartyId: job.clientPartyId, amount: createMoney(500, "EUR"), method: "cash", reference: "R-2" },
    flow.options.payment,
  );
  expect((await readPaymentEmail(server, server.database, message("payment-received", payment.id)))!.values).toEqual({
    amount: "5,00\u00a0€",
  });
  for (const identifier of ["payment-received", "refund-sent"] as const)
    expect(
      await readPaymentEmail(server, server.database, message(identifier, "01900000-0000-7000-8000-000000000000")),
    ).toBeNull();
});
