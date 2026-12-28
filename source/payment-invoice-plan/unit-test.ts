import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { readInvoice } from "@sharadox/invoice-web-library/invoice-read";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { planPaymentInvoices } from "@sharadox/platform-web-library/payment-invoice-plan";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { createRecordedInvoicingProvider } from "@sharadox/invoice-web-library/recorded-provider";
import { InvoicingProviderError } from "@sharadox/invoice-web-library/invoicing-provider-error";
import { createPaymentWebhookRoute } from "@sharadox/payment-web-library/payment-webhook-route";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { runPlatformHourly } from "@sharadox/platform-web-library/platform-hourly";
import { deliverPlatformMessages } from "@sharadox/platform-web-library/platform-message-deliver";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createPlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-send";
import { readOutsideBlockers } from "@sharadox/platform-web-library/outside-blocker-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";
import { createTestPdf } from "@sharadox/file-web-library/test-pdf";
import type { MemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage/type";
import type { InvoicingProvider } from "@sharadox/invoice-web-library/invoicing-provider/type";
import type { MemoryPaymentProvider } from "@sharadox/payment-web-library/memory-payment-provider/type";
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

/** A platform server whose invoicing provider can't issue (records-only) or fails every call, paid through its API. */
async function payThroughApi(invoicingProvider: InvoicingProvider) {
  const test = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
  const server = { ...test.server, invoicingProvider };
  const send = createPlatformMessageSend();
  const options = { server, registry: createPlatformRegistry(server, { roleIds: test.roleIds, send }) };
  const manager = await test.createCaller("vera", {
    roles: ["manager"],
    type: "artificial-intelligence",
    authenticatedAt: new Date(Date.now() + 60_000),
  });
  const flow = createPlatformFlow(server, { roleIds: test.roleIds, send });
  const call = async (path: string, input: unknown) => {
    const response = await answerPlatformApi(
      new Request(`https://platform.example.com${path}`, {
        method: "POST",
        headers: { authorization: `Bearer ${manager.token}` },
        body: JSON.stringify(input),
      }),
      options,
    );
    return { status: response.status, body: (await response.json()) as { result: never; refused?: string } };
  };
  const pay = async () => {
    const job = await acceptTestJob({ server, flow } as unknown as TestPlatformFlow, [
      { itemType: "curtain", quantity: 1, unitAmount: 20_000 },
    ]);
    const [deposit] = await listJobPaymentRequests(server.database, job.jobId, flow.options.payment);
    return { job, deposit: deposit!.request };
  };
  const blockers = async (taskIds: string[]) =>
    [...(await readOutsideBlockers(server.database, taskIds, flow)).values()].flat().map((blocker) => blocker.kind);
  const toInvoice = async () =>
    ((await call("/api/invoice/list", { states: ["draft"] })).body.result as { items: { id: string }[] }).items;
  const told = (identifier: string) =>
    server.database.selectFrom("message").select("subject_id").where("identifier", "=", identifier).execute();
  /** Records a draft as the document made elsewhere (`FR 2027/<number>`), its PDF uploaded first. */
  const recordDocument = async (draftInvoiceId: string, number: string, total: number) => {
    const pdf = await createTestPdf();
    const started = await call("/api/file/upload-create", {
      thing: "invoice",
      fileName: `FR 2027-${number}.pdf`,
      contentType: "application/pdf",
      byteSize: pdf.length,
    });
    const { uploadId, address } = started.body.result as { uploadId: string; address: { url: string } };
    await (server.files.fileStorage as MemoryFileStorage).put(
      new URL(address.url).pathname.slice(1),
      pdf,
      "application/pdf",
    );
    const file = await call("/api/file/upload-complete", { uploadId, thing: "invoice" });
    return call("/api/invoice/record", {
      draftInvoiceId,
      number: `FR 2027/${number}`,
      atcud: `JJ37GTBF-${number}`,
      issuedOn: "2027-01-04",
      total: { amount: total, currency: "EUR" },
      tax: { amount: Math.round((total * 23) / 123), currency: "EUR" },
      fileId: (file.body.result as { fileId: string }).fileId,
    });
  };
  return { test, server, flow, call, pay, blockers, toInvoice, told, recordDocument };
}

test("records payments while the provider can't issue: by staff and through the provider's webhook", async () => {
  const platform = await payThroughApi(createRecordedInvoicingProvider());
  const { server, flow, call, pay, blockers, toInvoice, told, recordDocument } = platform;
  // Recorded by Finance, through the API.
  const cash = await pay();
  expect(await blockers(cash.job.taskIds)).toContain("payment");
  const recorded = await call("/api/payment/record", {
    payerPartyId: cash.job.clientPartyId,
    amount: cash.deposit.owed,
    method: "cash",
    reference: "R-1",
    paymentRequestIds: [cash.deposit.id],
  });
  expect(recorded.status, JSON.stringify(recorded.body)).toBe(200);
  expect((await call("/api/payment-request/read", { paymentRequestId: cash.deposit.id })).body.result).toMatchObject({
    state: "paid",
  });
  expect(await blockers(cash.job.taskIds)).not.toContain("payment");
  // Paid online: the webhook answers 2xx once the payment is recorded.
  const online = await pay();
  const checkout = await call("/api/payment-request/checkout-create", {
    paymentRequestId: online.deposit.id,
    locale: "en",
    successUrl: "https://platform.example.com/en/finance",
    cancelUrl: "https://platform.example.com/en/finance",
  });
  expect(checkout.status, JSON.stringify(checkout.body)).toBe(200);
  const provider = server.paymentProvider as MemoryPaymentProvider;
  const webhook = await provider.pay(provider.sessions.at(-1)!.id);
  const answer = await createPaymentWebhookRoute({ database: server.database, options: flow.options.payment })(
    provider.request(webhook),
  );
  expect(answer.status).toBe(200);
  expect((await call("/api/payment-request/read", { paymentRequestId: online.deposit.id })).body.result).toMatchObject({
    state: "paid",
  });
  expect(await blockers(online.job.taskIds)).not.toContain("payment");
  // Each payment's invoice-receipt waits in To Invoice, and staff hear of each once, even after the hourly runs.
  await deliverPlatformMessages(server);
  const drafts = await toInvoice();
  expect(drafts).toHaveLength(2);
  for (let hour = 0; hour < 3; hour++)
    await runPlatformHourly(server, { send: createPlatformReminderSend(), message: createPlatformMessageSend() });
  expect((await told("invoice-queued")).map((row) => row.subject_id).sort()).toEqual(drafts.map(({ id }) => id).sort());
  expect(await told("invoice-failed")).toEqual([]);
  // Finance records the document made elsewhere for one: it leaves To Invoice, kept as the recorded document.
  const recordedDocument = await recordDocument(drafts[0]!.id, "1", 10_000);
  expect(recordedDocument.status, JSON.stringify(recordedDocument.body)).toBe(200);
  expect(recordedDocument.body.result).toMatchObject({ id: drafts[0]!.id, number: "FR 2027/1" });
  expect((await toInvoice()).map(({ id }) => id)).toEqual([drafts[1]!.id]);
  await platform.test.close();
});

test("a refund before its payment's document is recorded: its credit note waits in To Invoice once it is", async () => {
  const platform = await payThroughApi(createRecordedInvoicingProvider());
  const { call, pay, toInvoice, told, recordDocument } = platform;
  const { job, deposit } = await pay();
  const recorded = await call("/api/payment/record", {
    payerPartyId: job.clientPartyId,
    amount: deposit.owed,
    method: "cash",
    reference: "R-9",
    paymentRequestIds: [deposit.id],
  });
  expect(recorded.status, JSON.stringify(recorded.body)).toBe(200);
  const paymentId = (recorded.body.result as { id: string }).id;
  const refunded = await call("/api/payment/refund", {
    paymentId,
    amount: { amount: 1000, currency: "EUR" },
    reason: "Returned a cushion.",
  });
  expect(refunded.status, JSON.stringify(refunded.body)).toBe(200);
  // The invoice-receipt still waits to be recorded: nothing can credit it yet.
  const [receipt] = await toInvoice();
  expect(await toInvoice()).toHaveLength(1);
  const document = await recordDocument(receipt!.id, "9", deposit.owed.amount);
  expect(document.status, JSON.stringify(document.body)).toBe(200);
  // Recorded, the refund's credit note waits in To Invoice in its turn, and staff hear of it.
  const [note] = await toInvoice();
  expect(note).toMatchObject({ kind: "credit-note" });
  expect((await told("invoice-queued")).map((row) => row.subject_id)).toContain(note!.id);
  await platform.test.close();
});

test("tells staff once of an invoice its provider fails to issue, however many times it is tried again", async () => {
  const memory = createMemoryInvoicingProvider();
  const failing: InvoicingProvider = {
    ...memory,
    issueInvoiceReceipt: async () => {
      throw new InvoicingProviderError("provider-unavailable");
    },
  };
  const platform = await payThroughApi(failing);
  const { call, pay, blockers, toInvoice, told, server } = platform;
  const { job, deposit } = await pay();
  const recorded = await call("/api/payment/record", {
    payerPartyId: job.clientPartyId,
    amount: deposit.owed,
    method: "cash",
    reference: "R-2",
    paymentRequestIds: [deposit.id],
  });
  expect(recorded.status, JSON.stringify(recorded.body)).toBe(200);
  expect(await blockers(job.taskIds)).not.toContain("payment");
  for (let hour = 0; hour < 3; hour++)
    await runPlatformHourly(server, { send: createPlatformReminderSend(), message: createPlatformMessageSend() });
  const [draft] = await toInvoice();
  expect(draft).toBeDefined();
  expect((await told("invoice-failed")).map((row) => row.subject_id)).toEqual([draft!.id]);
  expect(await told("invoice-queued")).toEqual([]);
  await platform.test.close();
});
