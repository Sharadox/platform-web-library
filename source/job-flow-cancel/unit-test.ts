import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { cancelCommission } from "@sharadox/referral-web-library/commission-cancel";
import { planReminder } from "@sharadox/reminder-web-library/reminder-plan";
import { selectReminders } from "@sharadox/reminder-web-library/reminder-query";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { createStockReservation } from "@sharadox/stock-web-library/stock-reservation-create";
import { releaseStockReservation } from "@sharadox/stock-web-library/stock-reservation-release";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { cancelJob } from "@sharadox/work-web-library/job-cancel";
import { cancelJobFlow } from "@sharadox/platform-web-library/job-flow-cancel";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import {
  acceptTestJob,
  createTestAddress,
  createTestPlatformFlow,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

test("cancels what holds no money, the commission, the reservations and the reminders", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }], {
    prepare: ({ jobId }) => createTestReferral(test_, jobId),
  });
  const [deposit, remaining] = await listJobPaymentRequests(database, job.jobId, options.payment);
  await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: { amount: 1000, currency: "EUR" },
      method: "cash",
      reference: "R-1",
      allocations: [{ paymentRequestId: deposit!.request.id, amount: { amount: 1000, currency: "EUR" } }],
    },
    options.payment,
  );
  const stockItem = await createStockItem(database, { name: "Linho", sku: "LIN-NAT", unit: "meter" }, options.stock);
  const held = await createStockReservation(database, { stockItemId: stockItem.id, quantity: 2 });
  const used = await createStockReservation(database, { stockItemId: stockItem.id, quantity: 1 });
  await releaseStockReservation(database, used.id);
  await database
    .insertInto("item_stock_reservation")
    .values([
      { item_id: job.itemIds[0]!, stock_reservation_id: held.id },
      { item_id: job.itemIds[0]!, stock_reservation_id: used.id },
    ])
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
    .values({ task_id: job.taskIds[0]!, appointment_id: appointment.id })
    .execute();
  await planReminder(database, {
    identifier: "appointment-reminder",
    subjectId: appointment.id,
    dueAt: new Date("2027-01-11T10:00:00Z"),
  });
  await cancelJob(database, { jobId: job.jobId, reason: "Mudou de casa." });
  const canceled = await cancelJobFlow(database, { jobId: job.jobId, reason: "Mudou de casa." }, test_.flow);
  expect(canceled).toEqual({
    paymentRequestIds: [remaining!.request.id],
    commissionCanceled: true,
    stockReservationIds: [held.id],
    reminders: 4,
  });
  const states = (await listJobPaymentRequests(database, job.jobId, options.payment)).map(
    ({ request }) => request.state,
  );
  expect(states).toEqual(["partly-paid", "canceled"]);
  const { commission_id } = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  expect((await readCommission(database, { commissionId: commission_id }, options.referral)).state).toBe("canceled");
  const planned = await selectReminders(database).where("reminder.subject_id", "=", appointment.id).execute();
  expect(planned.map((reminder) => reminder.state)).toEqual(["canceled"]);
});

test("leaves a commission already canceled, and a job without one", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const referred = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }], {
    prepare: ({ jobId }) => createTestReferral(test_, jobId, { code: "RUI2027" }),
  });
  const { commission_id } = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", referred.jobId)
    .executeTakeFirstOrThrow();
  await cancelCommission(database, { commissionId: commission_id, reason: "Erro." }, options.referral);
  expect(await cancelJobFlow(database, { jobId: referred.jobId, reason: "Erro." }, test_.flow)).toMatchObject({
    commissionCanceled: false,
  });
  const alone = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  expect(await cancelJobFlow(database, { jobId: alone.jobId, reason: "Erro." }, test_.flow)).toMatchObject({
    commissionCanceled: false,
    stockReservationIds: [],
  });
});
