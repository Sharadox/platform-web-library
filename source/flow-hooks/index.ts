import type { Kysely } from "kysely";
import { addDays } from "@sharadox/time-web-library/day-add";
import { zonedTime } from "@sharadox/time-web-library/zoned-time";
import { createJobTasks } from "@sharadox/work-web-library/job-task-create";
import { readChangeOrder } from "@sharadox/work-web-library/change-order-read";
import { cancelReminders } from "@sharadox/reminder-web-library/reminder-cancel";
import { planReminder } from "@sharadox/reminder-web-library/reminder-plan";
import { appointmentReminderTime } from "@sharadox/schedule-web-library/appointment-reminder-time";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";
import { advanceJob } from "@sharadox/platform-web-library/job-advance";
import { copyItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-copy";
import { createJobCommission } from "@sharadox/platform-web-library/job-commission-create";
import { adjustJobCommission } from "@sharadox/platform-web-library/job-commission-adjust";
import { updateJobCommission } from "@sharadox/platform-web-library/job-commission-update";
import { cancelJobFlow } from "@sharadox/platform-web-library/job-flow-cancel";
import { adjustJobPayments } from "@sharadox/platform-web-library/job-payment-adjust";
import { createJobPaymentSchedule } from "@sharadox/platform-web-library/job-payment-schedule-create";
import { readOutsideBlockers } from "@sharadox/platform-web-library/outside-blocker-read";
import { readOutsideDates } from "@sharadox/platform-web-library/outside-date-read";
import { planPaymentInvoices } from "@sharadox/platform-web-library/payment-invoice-plan";
import { readPaymentRequestJob } from "@sharadox/platform-web-library/payment-request-job-read";
import { planRequestInvoice } from "@sharadox/platform-web-library/request-invoice-plan";
import { planRefundCreditNote } from "@sharadox/platform-web-library/refund-credit-note-plan";
import { reserveTaskMaterials } from "@sharadox/platform-web-library/task-material-reserve";
import { tellReadyTasks } from "@sharadox/platform-web-library/task-ready-tell";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import { readPlatformWorkers } from "@sharadox/platform-web-library/worker-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformHooks } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** The reminder rules the flow plans (reminder-web-library's identifiers; the application's rules send them). */
export const PLATFORM_REMINDERS = {
  payment: "payment-reminder",
  appointment: "appointment-reminder",
  quotation: ["quotation-follow-up", "quotation-expiring"],
} as const;

const platform = <Schema>(transaction: Kysely<Schema>) => transaction as unknown as Kysely<PlatformDatabase>;
const reminders = (transaction: Kysely<PlatformDatabase>) => transaction as unknown as Kysely<ReminderDatabase>;

/**
 * The flow's hooks over one flow (its server, options and messages): `createPlatformFlow` plugs them into the
 * libraries' options, `createPlatformHooks` gives them alone.
 *
 * - `onAccepted`: the item types' usual materials on the new items' tasks (`copyItemTypeMaterials`), the chosen optional job tasks, the quotation's follow-up and expiry reminders canceled, the payment
 *   schedule (the deposit sent), the referral's commission, `quotation-accepted` to the client and `job-accepted` to
 *   staff; its blocked tasks are noted, so staff hear when each becomes ready (`tellReadyTasks`).
 * - `onApplied`: the added items' usual materials on their tasks, the payment requests follow the change order's difference, the commission is recomputed, and a job
 *   the change left complete goes on (`advanceJob`).
 * - payments: a request sent says `payment-requested`, plans its reminders (`reminders.paymentDays` after its due
 *   day, at the start of the working day) and, with `invoicing.issueOn` `request`, plans its invoice; a request paid
 *   cancels its reminders, plans its invoice-receipts (`issueOn` `payment`) and advances the job; a request canceled
 *   cancels its reminders; a payment recorded says `payment-received`, a refund succeeded plans its credit note
 *   (`planRefundCreditNote`; or, while its payment's document is still to be made, once it is recorded or issued)
 *   and says `refund-sent` (its jobs'
 *   commissions follow the money that stayed: `adjustJobCommission`), a dispute
 *   opened `dispute-opened` to staff.
 * - the schedule: slots offered say `appointment-offered`, a slot chosen `slot-chosen` to staff, a confirmation
 *   `appointment-confirmed` and plans the reminder `reminders.appointmentHoursBefore` before; a change, a cancel or
 *   the visit done cancels the planned reminder (planned again while still confirmed).
 * - referrals: a code made says `referral-code-created` to its referrer, a commission earned `commission-earned`, a
 *   payout paid `commission-paid`; invoices: a document's first failure `invoice-failed` to
 *   staff (once, not at every retry), and with a provider that can't issue each planned document `invoice-queued`, to
 *   make in the company's invoicing program and record; the stock: an arrival sets what arrived aside for the items whose open tasks need it (`reserveTaskMaterials`) and says `material-arrived` to staff.
 * - the work's reads: `readOutsideBlockers`, `readOutsideDates`, `readWorkers`.
 * - the platform's own: `onWorkChanged` advances the job, `onJobCanceled` undoes what it had open.
 *
 * @example
 * const hooks = createFlowHooks(flow);
 */
export function createFlowHooks(flow: PlatformFlow): PlatformHooks {
  const { server, send } = flow;
  const { configuration } = server;
  const now = () => server.now?.() ?? new Date();
  const appointmentJob = async (transaction: Kysely<PlatformDatabase>, appointmentId: string) => {
    const links = await transaction
      .selectFrom("task_appointment")
      .select("task_id")
      .where("appointment_id", "=", appointmentId)
      .execute();
    const places = await readTaskPlaces(
      transaction,
      links.map((link) => link.task_id),
    );
    return [...places.values()][0]?.jobId ?? null;
  };
  /**
   * A provider that can't issue (records-only) leaves each planned document for Finance to make in the company's
   * invoicing program and record: staff hear of each once (`invoice-queued`), never as a failure.
   */
  const tellQueuedInvoices = async (database: Kysely<PlatformDatabase>, invoiceIds: (string | null)[]) => {
    if (server.invoicingProvider.capabilities.includes("issue")) return;
    for (const invoiceId of invoiceIds) {
      if (invoiceId === null) continue;
      // Every document the flow plans is a job's (`job_invoice`).
      const { job_id: jobId } = await database
        .selectFrom("job_invoice")
        .select("job_id")
        .where("invoice_id", "=", invoiceId)
        .executeTakeFirstOrThrow();
      await send({ identifier: "invoice-queued", audience: "staff", subjectId: invoiceId, jobId }, database);
    }
  };
  return {
    onAccepted: async (transaction, { quotationId, jobId, taskIds }) => {
      const database = platform(transaction);
      const optionalKeys = await flow.readOptionalTaskKeys(database, jobId);
      if (optionalKeys.length > 0) await createJobTasks(transaction, jobId, { optionalKeys });
      await copyItemTypeMaterials(database, taskIds);
      await cancelReminders(reminders(database), { subjectId: quotationId, identifiers: PLATFORM_REMINDERS.quotation });
      await createJobPaymentSchedule(database, jobId, flow);
      await createJobCommission(database, jobId, flow);
      await send({ identifier: "quotation-accepted", audience: "client", subjectId: quotationId, jobId }, database);
      await send({ identifier: "job-accepted", audience: "staff", subjectId: jobId, jobId }, database);
      await tellReadyTasks(database, flow, jobId);
    },
    onApplied: async (transaction, { changeOrderId, jobId, createdTaskIds }) => {
      const database = platform(transaction);
      await copyItemTypeMaterials(database, createdTaskIds);
      const changeOrder = (await readChangeOrder(transaction, changeOrderId, flow.options.work))!;
      if (changeOrder.difference)
        await adjustJobPayments(database, { jobId, difference: changeOrder.difference }, flow);
      await updateJobCommission(database, jobId, flow);
      await advanceJob(database, { jobId }, flow);
    },
    readOutsideBlockers: (database, taskIds) => readOutsideBlockers(platform(database), taskIds, flow),
    readOutsideDates: (database, taskIds) => readOutsideDates(platform(database), taskIds, server),
    readWorkers: (database) => readPlatformWorkers(platform(database)),
    onPaymentEvent: async (event, transaction) => {
      const database = platform(transaction);
      const { paymentRequestId } = event;
      if (event.name === "payment-recorded" || event.name === "refund-succeeded") {
        const subjectId = (event.name === "payment-recorded" ? event.paymentId : event.refundId)!;
        const identifier = event.name === "payment-recorded" ? "payment-received" : "refund-sent";
        if (event.name === "refund-succeeded")
          await tellQueuedInvoices(database, [await planRefundCreditNote(database, { refundId: subjectId }, flow)]);
        await send({ identifier, audience: "client", subjectId, jobId: null }, database);
        if (event.name === "refund-succeeded") {
          // The money given back no longer earns the referrer a commission.
          const jobs = await database
            .selectFrom("refund_allocation")
            .innerJoin("payment_allocation", "payment_allocation.id", "refund_allocation.payment_allocation_id")
            .innerJoin(
              "job_payment_request",
              "job_payment_request.payment_request_id",
              "payment_allocation.payment_request_id",
            )
            .select("job_payment_request.job_id")
            .distinct()
            .where("refund_allocation.refund_id", "=", subjectId)
            .execute();
          for (const { job_id } of jobs) await adjustJobCommission(database, job_id, flow);
        }
        return;
      }
      if (event.name === "dispute-created") {
        await send(
          { identifier: "dispute-opened", audience: "staff", subjectId: event.disputeId!, jobId: null },
          database,
        );
        return;
      }
      if (!paymentRequestId) return;
      if (event.name === "payment-request-sent") {
        const jobId = await readPaymentRequestJob(database, paymentRequestId);
        await send(
          { identifier: "payment-requested", audience: "client", subjectId: paymentRequestId, jobId },
          database,
        );
        const { due_date } = await database
          .selectFrom("payment_request")
          .select((expression) =>
            expression.fn<string>("to_char", [expression.ref("due_date"), expression.val("YYYY-MM-DD")]).as("due_date"),
          )
          .where("id", "=", paymentRequestId)
          .executeTakeFirstOrThrow();
        for (const days of configuration.reminders.paymentDays)
          await planReminder(
            reminders(database),
            {
              identifier: PLATFORM_REMINDERS.payment,
              subjectId: paymentRequestId,
              dueAt: zonedTime(
                addDays(due_date, days),
                configuration.scheduling.hours[0],
                configuration.company.timeZone,
              ),
            },
            { quietTime: flow.options.quietTime },
          );
        if (configuration.invoicing.issueOn === "request")
          await tellQueuedInvoices(database, [await planRequestInvoice(database, { paymentRequestId }, flow)]);
      } else if (event.name === "payment-request-paid") {
        await cancelReminders(reminders(database), {
          subjectId: paymentRequestId,
          identifiers: [PLATFORM_REMINDERS.payment],
        });
        if (configuration.invoicing.issueOn === "payment")
          await tellQueuedInvoices(database, await planPaymentInvoices(database, { paymentRequestId }, flow));
        const jobId = await readPaymentRequestJob(database, paymentRequestId);
        if (jobId) await advanceJob(database, { jobId }, flow);
      } else if (event.name === "payment-request-canceled") {
        await cancelReminders(reminders(database), {
          subjectId: paymentRequestId,
          identifiers: [PLATFORM_REMINDERS.payment],
        });
      }
    },
    onScheduleEvent: async ({ name, appointment }, transaction) => {
      const database = platform(transaction);
      const jobId = await appointmentJob(database, appointment.id);
      const subjectId = appointment.id;
      if (name === "appointment-slots-offered")
        await send({ identifier: "appointment-offered", audience: "client", subjectId, jobId }, database);
      else if (name === "appointment-slot-chosen")
        await send({ identifier: "slot-chosen", audience: "staff", subjectId, jobId }, database);
      else if (name === "appointment-created") return;
      if (name === "appointment-confirmed")
        await send({ identifier: "appointment-confirmed", audience: "client", subjectId, jobId }, database);
      if (name === "appointment-updated" || name === "appointment-canceled" || name === "appointment-finished")
        await cancelReminders(reminders(database), { subjectId, identifiers: [PLATFORM_REMINDERS.appointment] });
      if (appointment.state === "confirmed" && (name === "appointment-confirmed" || name === "appointment-updated")) {
        const dueAt = appointmentReminderTime(appointment, configuration.reminders.appointmentHoursBefore, now());
        if (dueAt)
          await planReminder(
            reminders(database),
            { identifier: PLATFORM_REMINDERS.appointment, subjectId, dueAt },
            { quietTime: flow.options.quietTime },
          );
      }
    },
    onReferralEvent: async (event, transaction) => {
      const database = platform(transaction);
      if (event.name === "referral-code-created") {
        const message = { identifier: "referral-code-created", subjectId: event.referralCodeId } as const;
        await send({ ...message, audience: "referrer", jobId: null }, database);
        return;
      }
      if (event.name === "commission-payout-paid") {
        const message = { identifier: "commission-paid", subjectId: event.commissionPayoutId } as const;
        await send({ ...message, audience: "referrer", jobId: null }, database);
        return;
      }
      if (event.name !== "commission-earned") return;
      const link = await database
        .selectFrom("job_commission")
        .select("job_id")
        .where("commission_id", "=", event.commissionId)
        .executeTakeFirst();
      await send(
        {
          identifier: "commission-earned",
          audience: "referrer",
          subjectId: event.commissionId,
          jobId: link?.job_id ?? null,
        },
        database,
      );
    },
    onInvoiceEvent: async (event) => {
      if (event.type === "invoice-recorded" || event.type === "invoice-issued") {
        // A refund made while its payment's document was still to be made (recorded elsewhere, or not issued yet)
        // couldn't credit it: now it can, so its credit note is planned in its turn.
        const waiting = await server.database
          .selectFrom("payment_invoice")
          .innerJoin("refund", "refund.payment_id", "payment_invoice.payment_id")
          .innerJoin("refund_succeeded", "refund_succeeded.refund_id", "refund.id")
          .select("refund.id")
          .where("payment_invoice.invoice_id", "=", event.invoice.id)
          .where(({ not, exists, selectFrom }) =>
            not(
              exists(selectFrom("refund_invoice").select("id").whereRef("refund_invoice.refund_id", "=", "refund.id")),
            ),
          )
          .orderBy("refund.id")
          .execute();
        for (const { id } of waiting)
          await tellQueuedInvoices(server.database, [
            await planRefundCreditNote(server.database, { refundId: id }, flow),
          ]);
        return;
      }
      // Staff hear of a document's first failure; the hourly retries after it say nothing new.
      if (event.type !== "invoice-failed" || event.invoice.failures.length !== 1) return;
      const link = await server.database
        .selectFrom("job_invoice")
        .select("job_id")
        .where("invoice_id", "=", event.invoice.id)
        .executeTakeFirst();
      await send(
        { identifier: "invoice-failed", audience: "staff", subjectId: event.invoice.id, jobId: link?.job_id ?? null },
        server.database,
      );
    },
    onStockEvent: async (event, transaction) => {
      if (event.name !== "arrival-recorded") return;
      // What arrived is set aside for the items whose tasks need it.
      await reserveTaskMaterials(
        platform(transaction),
        event.supplierOrder.lines.map((line) => line.stockItemId),
        flow.options.stock,
      );
      await send(
        { identifier: "material-arrived", audience: "staff", subjectId: event.supplierOrder.id, jobId: null },
        platform(transaction),
      );
    },
    onWorkChanged: async (transaction, { jobId, before }) => {
      await advanceJob(transaction, { jobId, ...(before ? { before } : {}) }, flow);
    },
    onJobCanceled: async (transaction, canceled) => {
      await cancelJobFlow(transaction, canceled, flow);
    },
  };
}
