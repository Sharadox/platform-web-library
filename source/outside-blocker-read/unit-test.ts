import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { refundPayment } from "@sharadox/payment-web-library/refund-create";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { createWarehouse } from "@sharadox/stock-web-library/warehouse-create";
import { createStorageLocation } from "@sharadox/stock-web-library/storage-location-create";
import { adjustStock } from "@sharadox/stock-web-library/stock-adjust";
import { createStockReservation } from "@sharadox/stock-web-library/stock-reservation-create";
import { createSupplierOrder } from "@sharadox/stock-web-library/supplier-order-create";
import { recordArrival } from "@sharadox/stock-web-library/arrival-record";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { confirmAppointment } from "@sharadox/schedule-web-library/appointment-confirm";
import { cancelAppointment } from "@sharadox/schedule-web-library/appointment-cancel";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readOutsideBlockers } from "@sharadox/platform-web-library/outside-blocker-read";
import {
  acceptTestJob,
  createTestAddress,
  createTestPlatformFlow,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({
    now: () => new Date("2027-01-04T10:00:00Z"),
    flow: { readOptionalTaskKeys: async () => ["installation"] },
  });
});
afterAll(() => test_.close());

test("blocks on materials, payment gates and visits without a confirmed appointment", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const tasks = await database
    .selectFrom("task")
    .innerJoin("task_type", "task_type.id", "task.task_type_id")
    .leftJoin("task_item", "task_item.task_id", "task.id")
    .leftJoin("item", "item.id", "task_item.item_id")
    .leftJoin("task_job", "task_job.task_id", "task.id")
    .select(["task.id", "task_type.identifier"])
    .where((expression) =>
      expression.or([expression("item.job_id", "=", job.jobId), expression("task_job.job_id", "=", job.jobId)]),
    )
    .execute();
  const id = (identifier: string) => tasks.find((task) => task.identifier === identifier)!.id;
  const [cutting, sewing, installation] = [id("cutting"), id("sewing"), id("installation")];
  const read = async () => {
    const blockers = await readOutsideBlockers(database, [cutting, sewing, installation], test_.flow);
    return Object.fromEntries(
      [cutting, sewing, installation].map((taskId) => [
        taskId,
        (blockers.get(taskId) ?? []).map((blocker) => [blocker.kind, blocker.subjectId, blocker.expectedOn]),
      ]),
    );
  };
  const [deposit, remaining] = (await listJobPaymentRequests(database, job.jobId, options.payment)).map(
    ({ request }) => request.id,
  );
  expect(await read()).toEqual({
    [cutting]: [["payment", deposit, null]],
    [sewing]: [["payment", deposit, null]],
    [installation]: [
      ["payment", remaining, null],
      ["appointment", null, null],
    ],
  });

  await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: { amount: 5000, currency: "EUR" },
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!],
    },
    options.payment,
  );
  const linen = await createStockItem(database, { name: "Linho", sku: "LIN-NAT", unit: "meter" }, options.stock);
  const warehouseId = await createWarehouse(database, { identifier: "workshop" });
  const location = await createStorageLocation(database, { warehouseId, code: "A-01" });
  await adjustStock(database, {
    stockItemId: linen.id,
    storageLocationId: location.id,
    counted: 3,
    reason: "Contagem.",
  });
  const other = await createStockReservation(database, { stockItemId: linen.id, quantity: 2 });
  const own = await createStockReservation(database, { stockItemId: linen.id, quantity: 1 });
  await database
    .insertInto("item_stock_reservation")
    .values({ item_id: job.itemIds[0]!, stock_reservation_id: own.id })
    .execute();
  await database
    .insertInto("task_material")
    .values({ task_id: cutting, stock_item_id: linen.id, quantity: "3.5" })
    .execute();
  const supplierPartyId = await createParty(database, { name: "Têxteis Lda", kind: "company" });
  const order = await createSupplierOrder(
    database,
    {
      supplierPartyId,
      expectedOn: "2027-01-15",
      lines: [{ stockItemId: linen.id, quantity: 5, unitCostAmount: 800 }],
      place: true,
    },
    options.stock,
  );
  const lineId = order.lines[0]!.id;
  await recordArrival(
    database,
    { supplierOrderLineId: lineId, quantity: 2, storageLocationId: location.id },
    options.stock,
  );
  const { id: materialId } = await database
    .insertInto("task_material")
    .values({ task_id: sewing, stock_item_id: linen.id, quantity: 5 })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("task_material_line")
    .values({ task_material_id: materialId, supplier_order_line_id: lineId })
    .execute();
  const appointment = await createAppointment(
    database,
    {
      addressId: await createTestAddress(test_),
      startsAt: new Date("2027-01-12T10:00:00Z"),
      endsAt: new Date("2027-01-12T12:00:00Z"),
    },
    options.schedule,
  );
  await database
    .insertInto("task_appointment")
    .values({ task_id: installation, appointment_id: appointment.id })
    .execute();
  expect(await read()).toEqual({
    [cutting]: [["material", linen.id, null]],
    [sewing]: [["material", lineId, "2027-01-15"]],
    [installation]: [
      ["payment", remaining, null],
      ["appointment", appointment.id, null],
    ],
  });

  await recordArrival(
    database,
    { supplierOrderLineId: lineId, quantity: 3, storageLocationId: location.id },
    options.stock,
  );
  await confirmAppointment(database, appointment.id, options.schedule);
  const blockers = await read();
  expect(blockers[cutting]).toEqual([]);
  expect(blockers[sewing]).toEqual([]);
  expect(blockers[installation]).toEqual([["payment", remaining, null]]);
  await cancelAppointment(database, { appointmentId: appointment.id, reason: "O cliente pediu." }, options.schedule);
  expect((await read())[installation]).toEqual([
    ["payment", remaining, null],
    ["appointment", null, null],
  ]);
  expect(other.id).toBeTruthy();
  const second = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 2000 }]);
  const thread = await createStockItem(database, { name: "Linha", sku: "LIN-HA", unit: "meter" }, options.stock);
  await database
    .insertInto("task_material")
    .values({ task_id: second.taskIds[0]!, stock_item_id: thread.id, quantity: 1 })
    .execute();
  const both = await readOutsideBlockers(database, [cutting, second.taskIds[0]!], test_.flow);
  expect(both.get(cutting)).toBeUndefined();
  expect(both.get(second.taskIds[0]!)!.map((blocker) => blocker.kind)).toEqual(["material", "payment"]);
  expect(await readOutsideBlockers(database, [], test_.flow)).toEqual(new Map());
});

test("a refund never blocks the work its payment opened again", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 4000 }]);
  const [deposit] = (await listJobPaymentRequests(database, job.jobId, options.payment)).map(({ request }) => request);
  const payment = await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.amount,
      method: "cash",
      reference: "R-2",
      paymentRequestIds: [deposit!.id],
    },
    options.payment,
  );
  const kinds = async () =>
    ((await readOutsideBlockers(database, [job.taskIds[0]!], test_.flow)).get(job.taskIds[0]!) ?? []).map(
      (blocker) => blocker.kind,
    );
  expect(await kinds()).toEqual([]);
  await refundPayment(
    database,
    { paymentId: payment.id, amount: { amount: 1000, currency: "EUR" }, reason: "Uma almofada a menos." },
    options.payment,
  );
  expect(await kinds()).toEqual([]);
  const [after] = await listJobPaymentRequests(database, job.jobId, options.payment);
  expect(after!.request).toMatchObject({ state: "paid", refunded: { amount: 1000, currency: "EUR" } });
});
