import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { refundPayment } from "@sharadox/payment-web-library/refund-create";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { sendPaymentRequest } from "@sharadox/payment-web-library/payment-request-send";
import { cancelPaymentRequest } from "@sharadox/payment-web-library/payment-request-cancel";
import { selectReminders } from "@sharadox/reminder-web-library/reminder-query";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { chooseAppointmentSlot } from "@sharadox/schedule-web-library/appointment-slot-choose";
import { confirmAppointment } from "@sharadox/schedule-web-library/appointment-confirm";
import { updateAppointment } from "@sharadox/schedule-web-library/appointment-update";
import { finishAppointment } from "@sharadox/schedule-web-library/appointment-finish";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { createWarehouse } from "@sharadox/stock-web-library/warehouse-create";
import { createStorageLocation } from "@sharadox/stock-web-library/storage-location-create";
import { createSupplierOrder } from "@sharadox/stock-web-library/supplier-order-create";
import { recordArrival } from "@sharadox/stock-web-library/arrival-record";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createChangeOrder } from "@sharadox/work-web-library/change-order-create";
import { cancelJob } from "@sharadox/work-web-library/job-cancel";
import { writeItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-write";
import { createRecordedInvoicingProvider } from "@sharadox/invoice-web-library/recorded-provider";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { PLATFORM_REMINDERS } from "@sharadox/platform-web-library/flow-hooks";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readJobProgress } from "@sharadox/platform-web-library/job-progress-read";
import {
  acceptTestJob,
  createTestAcceptedJob,
  createTestAddress,
  createTestPlatformFlow,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

const NOW = new Date("2027-01-04T10:00:00Z");
const euro = (amount: number) => ({ amount, currency: "EUR" });
let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({
    now: () => NOW,
    flow: { readOptionalTaskKeys: async () => ["installation"] },
  });
});
afterAll(() => test_.close());

const since = (count: number) => test_.messages.slice(count).map((message) => [message.identifier, message.audience]);
const reminders = (subjectId: string) =>
  selectReminders(test_.server.database)
    .where("reminder.subject_id", "=", subjectId)
    .orderBy("reminder.due_at")
    .execute();

test("acceptance asks the deposit, plans its reminders, makes the optional tasks and tells client and staff", async () => {
  const count = test_.messages.length;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  expect(since(count)).toEqual([
    ["payment-requested", "client"],
    ["quotation-accepted", "client"],
    ["job-accepted", "staff"],
  ]);
  const [deposit] = await listJobPaymentRequests(test_.server.database, job.jobId, test_.flow.options.payment);
  expect(
    (await reminders(deposit!.request.id)).map((reminder) => [reminder.identifier, reminder.dueAt.toISOString()]),
  ).toEqual([
    [PLATFORM_REMINDERS.payment, "2027-01-07T09:00:00.000Z"],
    [PLATFORM_REMINDERS.payment, "2027-01-11T09:00:00.000Z"],
    [PLATFORM_REMINDERS.payment, "2027-01-18T09:00:00.000Z"],
  ]);
  const installation = await test_.server.database
    .selectFrom("task_job")
    .select("task_id")
    .where("job_id", "=", job.jobId)
    .execute();
  expect(installation).toHaveLength(1);
});

test("acceptance and an applied change order put the item types' usual materials on the new items' tasks", async () => {
  const { database } = test_.server;
  const { id: linenId } = await createStockItem(
    database,
    { name: "Linen", sku: "LIN-NAT", unit: "meter" },
    { currency: "EUR" },
  );
  await writeItemTypeMaterials(database, [
    { identifier: "curtain", materials: [{ stockItem: "LIN-NAT", required: true }] },
  ]);
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 3, unitAmount: 10_000 }]);
  const quantities = async (taskIds: string[]) =>
    (
      await database
        .selectFrom("task_material")
        .select(["stock_item_id", "quantity"])
        .where("task_id", "in", taskIds)
        .execute()
    ).map((row) => [row.stock_item_id, Number(row.quantity)]);
  expect(await quantities(job.taskIds)).toEqual([[linenId, 3]]);
  const { id: itemTypeId } = await database
    .selectFrom("item_type")
    .select("id")
    .where("identifier", "=", "curtain")
    .executeTakeFirstOrThrow();
  const { changeOrderId } = await createChangeOrder(database, {
    jobId: job.jobId,
    addItems: [{ itemTypeId, description: "Outra cortina", quantity: 1.5, unitAmount: 5000 }],
  });
  const added = await createTestAcceptedJob(test_, [{ itemType: "curtain", quantity: 1.5, unitAmount: 5000 }]);
  await inTransaction(database, (transaction) =>
    test_.flow.hooks.onApplied!(transaction as never, {
      changeOrderId,
      jobId: job.jobId,
      addedItemIds: added.itemIds,
      removedItemIds: [],
      createdTaskIds: added.taskIds,
      jobDelivered: false,
    }),
  );
  expect(await quantities(added.taskIds)).toEqual([[linenId, 1.5]]);
  await writeItemTypeMaterials(database, [{ identifier: "curtain" }]);
});

test("payments: received, refunded, paid and canceled requests, and requests of no job", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const [deposit, remaining] = await listJobPaymentRequests(database, job.jobId, options.payment);
  const count = test_.messages.length;
  const payment = await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: euro(6000),
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!.request.id],
    },
    options.payment,
  );
  // The deposit paid, the cushion's sewing is no longer blocked: its Roles hear it.
  expect(since(count)).toEqual([
    ["payment-received", "client"],
    ["task-ready", "staff"],
  ]);
  expect((await reminders(deposit!.request.id)).map((reminder) => reminder.state)).toEqual([
    "canceled",
    "canceled",
    "canceled",
  ]);
  expect(
    await database.selectFrom("job_invoice").select("invoice_id").where("job_id", "=", job.jobId).execute(),
  ).toHaveLength(1);
  await refundPayment(database, { paymentId: payment.id, amount: euro(1000), reason: "A mais." }, options.payment);
  expect(since(count).at(-1)).toEqual(["refund-sent", "client"]);
  await sendPaymentRequest(database, { paymentRequestId: remaining!.request.id }, options.payment);
  await cancelPaymentRequest(database, { paymentRequestId: remaining!.request.id, reason: "Oferta." }, options.payment);
  expect((await reminders(remaining!.request.id)).map((reminder) => reminder.state)).toEqual([
    "canceled",
    "canceled",
    "canceled",
  ]);
  const alone = await createPaymentRequest(
    database,
    { payerPartyId: job.clientPartyId, amount: euro(1000), dueDate: "2027-01-10" },
    options.payment,
  );
  const manual = createPlatformFlow({
    ...test_.server,
    configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, invoicing: { issueOn: "manual" } },
  });
  await sendPaymentRequest(database, { paymentRequestId: alone.id }, manual.options.payment);
  await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: euro(1000),
      method: "cash",
      reference: "R-2",
      paymentRequestIds: [alone.id],
    },
    manual.options.payment,
  );
  expect(test_.messages.filter((message) => message.subjectId === alone.id)).toEqual([]);
});

test("the schedule: offered, chosen, confirmed, moved, done, with the visit's reminder", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const { task_id } = await database
    .selectFrom("task_job")
    .select("task_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const addressId = await createTestAddress(test_);
  const count = test_.messages.length;
  const offered = await createAppointment(
    database,
    {
      addressId,
      slots: [
        { startsAt: new Date("2027-01-12T10:00:00Z"), endsAt: new Date("2027-01-12T12:00:00Z") },
        { startsAt: new Date("2027-01-13T10:00:00Z"), endsAt: new Date("2027-01-13T12:00:00Z") },
      ],
    },
    { ...options.schedule, onEvent: undefined },
  );
  await database.insertInto("task_appointment").values({ task_id, appointment_id: offered.id }).execute();
  const { offerAppointmentSlots } = await import("@sharadox/schedule-web-library/appointment-slot-offer");
  const again = await offerAppointmentSlots(
    database,
    { appointmentId: offered.id, slots: offered.slots.map(({ startsAt, endsAt }) => ({ startsAt, endsAt })) },
    options.schedule,
  );
  await chooseAppointmentSlot(database, { appointmentId: offered.id, slotId: again.slots[0]!.id }, options.schedule);
  expect(since(count)).toEqual([
    ["appointment-offered", "client"],
    ["slot-chosen", "staff"],
    ["appointment-confirmed", "client"],
  ]);
  expect(test_.messages.at(-1)).toMatchObject({ subjectId: offered.id, jobId: job.jobId });
  const planned = async () =>
    (await reminders(offered.id))
      .filter((reminder) => reminder.state === "planned")
      .map((reminder) => reminder.dueAt.toISOString());
  expect(await planned()).toEqual(["2027-01-11T10:00:00.000Z"]);
  await updateAppointment(
    database,
    { appointmentId: offered.id, addressId: await createTestAddress(test_) },
    options.schedule,
  );
  expect(await planned()).toEqual(["2027-01-11T10:00:00.000Z"]);
  await finishAppointment(database, offered.id, options.schedule);
  expect(await planned()).toEqual([]);
  const soon = await createAppointment(
    database,
    { addressId, startsAt: new Date("2027-01-04T12:00:00Z"), endsAt: new Date("2027-01-04T13:00:00Z") },
    options.schedule,
  );
  await confirmAppointment(database, soon.id, options.schedule);
  expect(await reminders(soon.id)).toEqual([]);
  expect(test_.messages.at(-1)).toMatchObject({ identifier: "appointment-confirmed", jobId: null });
  const real = createPlatformFlow({ ...test_.server, now: undefined });
  const later = await createAppointment(
    database,
    { addressId, startsAt: new Date("2027-03-02T10:00:00Z"), endsAt: new Date("2027-03-02T11:00:00Z") },
    real.options.schedule,
  );
  await confirmAppointment(database, later.id, real.options.schedule);
  expect((await reminders(later.id)).map((reminder) => reminder.dueAt.toISOString())).toEqual([
    "2027-03-01T10:00:00.000Z",
  ]);
  expect(await test_.flow.hooks.readWorkers!(database)).toEqual([]);
});

test("change orders, work changes and cancels go through the flow", async () => {
  const { database } = test_.server;
  const { options, hooks } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }], {
    prepare: ({ jobId }) => createTestReferral(test_, jobId),
  });
  const { id: itemTypeId } = await database
    .selectFrom("item_type")
    .select("id")
    .where("identifier", "=", "cushion")
    .executeTakeFirstOrThrow();
  const { changeOrderId } = await createChangeOrder(database, {
    jobId: job.jobId,
    addItems: [{ itemTypeId, description: "Outra almofada", quantity: 1, unitAmount: 2000 }],
  });
  await inTransaction(database, (transaction) =>
    hooks.onApplied!(transaction as never, {
      changeOrderId,
      jobId: job.jobId,
      addedItemIds: [],
      removedItemIds: [],
      createdTaskIds: [],
      jobDelivered: false,
    }),
  );
  const requests = await listJobPaymentRequests(database, job.jobId, options.payment);
  expect(requests.map(({ request }) => request.amount.amount)).toEqual([5000, 7000]);
  const before = await readJobProgress(database, job.jobId, test_.flow);
  await inTransaction(database, (transaction) => hooks.onWorkChanged!(transaction, { jobId: job.jobId, before }));
  await inTransaction(database, (transaction) => hooks.onWorkChanged!(transaction, { jobId: job.jobId }));
  await cancelJob(database, { jobId: job.jobId, reason: "Desistiu." });
  await inTransaction(database, (transaction) =>
    hooks.onJobCanceled!(transaction, { jobId: job.jobId, reason: "Desistiu." }),
  );
  expect(
    (await listJobPaymentRequests(database, job.jobId, options.payment)).map(({ request }) => request.state),
  ).toEqual(["canceled", "canceled"]);
});

test("a change order with no total, commissions earned, invoices failed and arrivals tell what they should", async () => {
  const { database } = test_.server;
  const { options, hooks } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }], {
    prepare: ({ jobId }) => createTestReferral(test_, jobId, { code: "EVA2027" }),
  });
  const { id: itemTypeId } = await database
    .selectFrom("item_type")
    .select("id")
    .where("identifier", "=", "cushion")
    .executeTakeFirstOrThrow();
  const { changeOrderId } = await createChangeOrder(database, {
    jobId: job.jobId,
    addItems: [{ itemTypeId, description: "Outra", quantity: 1, unitAmount: 1000 }],
  });
  const price = await database
    .selectFrom("item_price")
    .selectAll()
    .where("item_id", "=", job.itemIds[0]!)
    .executeTakeFirstOrThrow();
  await database.deleteFrom("item_price").where("item_id", "=", job.itemIds[0]!).execute();
  await inTransaction(database, (transaction) =>
    hooks.onApplied!(transaction as never, {
      changeOrderId,
      jobId: job.jobId,
      addedItemIds: [],
      removedItemIds: [],
      createdTaskIds: [],
      jobDelivered: false,
    }),
  );
  await database
    .insertInto("item_price")
    .values({ item_id: price.item_id, unit_amount: Number(price.unit_amount), tax_rate_id: price.tax_rate_id })
    .execute();
  expect(
    (await listJobPaymentRequests(database, job.jobId, options.payment)).map(({ request }) => request.amount.amount),
  ).toEqual([5000, 5000]);
  const count = test_.messages.length;
  for (const { request } of await listJobPaymentRequests(database, job.jobId, options.payment))
    await recordPayment(
      database,
      {
        payerPartyId: job.clientPartyId,
        amount: request.amount,
        method: "cash",
        reference: `R-${request.number}`,
        paymentRequestIds: [request.id],
      },
      options.payment,
    );
  expect(since(count)).toContainEqual(["commission-earned", "referrer"]);
  const { commission_id } = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  await hooks.onReferralEvent!(
    { name: "commission-earned", commissionId: "01a29a7e-0000-7000-8000-000000000000" },
    database,
  );
  await hooks.onReferralEvent!({ name: "commission-created", commissionId: commission_id }, database);
  expect(test_.messages.at(-1)).toMatchObject({ identifier: "commission-earned", jobId: null });
  // A code made and a payout paid tell the referrer; a dispute opened tells staff.
  await hooks.onReferralEvent!({ name: "referral-code-created", referralCodeId: commission_id }, database);
  expect(test_.messages.at(-1)).toEqual({
    identifier: "referral-code-created",
    audience: "referrer",
    subjectId: commission_id,
    jobId: null,
  });
  await hooks.onReferralEvent!({ name: "commission-payout-paid", commissionPayoutId: commission_id }, database);
  expect(test_.messages.at(-1)).toEqual({
    identifier: "commission-paid",
    audience: "referrer",
    subjectId: commission_id,
    jobId: null,
  });
  await hooks.onPaymentEvent!({ name: "dispute-created", paymentId: commission_id, disputeId: job.jobId }, database);
  expect(test_.messages.at(-1)).toEqual({
    identifier: "dispute-opened",
    audience: "staff",
    subjectId: job.jobId,
    jobId: null,
  });
  const [{ invoice_id }] = (await database
    .selectFrom("job_invoice")
    .select("invoice_id")
    .where("job_id", "=", job.jobId)
    .execute()) as [{ invoice_id: string }];
  await hooks.onInvoiceEvent!({
    type: "invoice-failed",
    invoice: { id: invoice_id, failures: [{}] } as never,
    messageIdentifier: "provider-down",
  });
  expect(test_.messages.at(-1)).toEqual({
    identifier: "invoice-failed",
    audience: "staff",
    subjectId: invoice_id,
    jobId: job.jobId,
  });
  await hooks.onInvoiceEvent!({
    type: "invoice-failed",
    invoice: { id: commission_id, failures: [{}] } as never,
    messageIdentifier: "provider-down",
  });
  expect(test_.messages.at(-1)).toMatchObject({ jobId: null });
  const after = test_.messages.length;
  // Its retries after the first failure tell nothing new.
  await hooks.onInvoiceEvent!({
    type: "invoice-failed",
    invoice: { id: invoice_id, failures: [{}, {}] } as never,
    messageIdentifier: "provider-down",
  });
  await hooks.onInvoiceEvent!({ type: "invoice-issued", invoice: { id: invoice_id } as never });
  const linen = await createStockItem(database, { name: "Linho", sku: "LIN-2", unit: "meter" }, options.stock);
  const warehouseId = await createWarehouse(database, { identifier: "store" });
  const location = await createStorageLocation(database, { warehouseId, code: "B-01" });
  const supplierPartyId = await createParty(database, { name: "Têxteis Lda", kind: "company" });
  const order = await createSupplierOrder(
    database,
    { supplierPartyId, lines: [{ stockItemId: linen.id, quantity: 2, unitCostAmount: 800 }], place: true },
    options.stock,
  );
  await recordArrival(
    database,
    { supplierOrderLineId: order.lines[0]!.id, quantity: 2, storageLocationId: location.id },
    options.stock,
  );
  expect(since(after)).toEqual([["material-arrived", "staff"]]);
});

test("a records-only company hears once of each document to record, a request's invoice too; none for no job", async () => {
  const told: PlatformMessage[] = [];
  const configuration = {
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    invoicing: { ...EXAMPLE_PLATFORM_CONFIGURATION.invoicing, issueOn: "request" as const },
  };
  const server = { ...test_.server, configuration, invoicingProvider: createRecordedInvoicingProvider() };
  const flow = createPlatformFlow(server, { send: async (message) => void told.push(message) });
  const job = await acceptTestJob({ ...test_, server, flow }, [
    { itemType: "cushion", quantity: 1, unitAmount: 10_000 },
  ]);
  const queued = () => told.filter((message) => message.identifier === "invoice-queued");
  // The deposit sent with the acceptance: its invoice waits to be recorded.
  const [invoice] = await server.database
    .selectFrom("job_invoice")
    .select("invoice_id")
    .where("job_id", "=", job.jobId)
    .execute();
  expect(queued()).toEqual([
    { identifier: "invoice-queued", audience: "staff", subjectId: invoice!.invoice_id, jobId: job.jobId },
  ]);
  const alone = await createPaymentRequest(
    server.database,
    { payerPartyId: job.clientPartyId, amount: euro(1000), dueDate: "2027-01-10" },
    flow.options.payment,
  );
  await sendPaymentRequest(server.database, { paymentRequestId: alone.id }, flow.options.payment);
  expect(queued()).toHaveLength(1);
});
