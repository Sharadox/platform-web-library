import type { Kysely } from "kysely";
import { cancelPaymentRequest } from "@sharadox/payment-web-library/payment-request-cancel";
import { cancelCommission } from "@sharadox/referral-web-library/commission-cancel";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { cancelReminders } from "@sharadox/reminder-web-library/reminder-cancel";
import { releaseStockReservation } from "@sharadox/stock-web-library/stock-reservation-release";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";
import type { StockDatabase } from "@sharadox/stock-web-library/stock-database/type";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** What canceling a job undid besides the work. */
export interface JobFlowCanceled {
  /** The requests canceled (those holding money stay, for Finance to refund). */
  paymentRequestIds: string[];
  commissionCanceled: boolean;
  /** The stock reservations released. */
  stockReservationIds: string[];
  /** How many planned reminders were canceled. */
  reminders: number;
}

/**
 * Undoes what a canceled job still had open, in the cancel's transaction (after work-web-library's `cancelJob`): its
 * payment requests holding no money are canceled with the job's reason (refunds of what was paid stay Finance's), its
 * commission is canceled unless already in a payout or paid, its items' stock reservations are released, and the
 * reminders planned for it, its quotations, requests and appointments are canceled.
 *
 * @example
 * await cancelJob(transaction, { jobId, reason });
 * await cancelJobFlow(transaction, { jobId, reason }, flow);
 */
export async function cancelJobFlow(
  database: Kysely<PlatformDatabase>,
  { jobId, reason }: { jobId: string; reason: string },
  { options }: Pick<PlatformFlow, "options">,
): Promise<JobFlowCanceled> {
  const requests = (await listJobPaymentRequests(database, jobId, options.payment)).map(({ request }) => request);
  const paymentRequestIds: string[] = [];
  for (const request of requests)
    if (request.state !== "canceled" && request.state !== "paid" && request.paid.amount === 0) {
      await cancelPaymentRequest(
        database as unknown as Kysely<PaymentDatabase>,
        { paymentRequestId: request.id, reason },
        options.payment,
      );
      paymentRequestIds.push(request.id);
    }
  let commissionCanceled = false;
  const link = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", jobId)
    .executeTakeFirst();
  if (link) {
    const referral = database as unknown as Kysely<ReferralDatabase>;
    const commission = await readCommission(referral, { commissionId: link.commission_id }, options.referral);
    if (commission.state === "pending" || commission.state === "earned") {
      await cancelCommission(referral, { commissionId: commission.id, reason }, options.referral);
      commissionCanceled = true;
    }
  }
  const reservations = await database
    .selectFrom("item_stock_reservation as link")
    .innerJoin("item", "item.id", "link.item_id")
    .select("link.stock_reservation_id")
    .where("item.job_id", "=", jobId)
    .where((expression) =>
      expression.not(
        expression.exists(
          expression
            .selectFrom("stock_reservation_released as released")
            .whereRef("released.stock_reservation_id", "=", "link.stock_reservation_id"),
        ),
      ),
    )
    .execute();
  for (const { stock_reservation_id } of reservations)
    await releaseStockReservation(database as unknown as Kysely<StockDatabase>, stock_reservation_id, options.stock);
  const quotations = await database.selectFrom("quotation").select("id").where("job_id", "=", jobId).execute();
  const appointments = await database
    .selectFrom("task_appointment")
    .innerJoin("task_item", "task_item.task_id", "task_appointment.task_id")
    .innerJoin("item", "item.id", "task_item.item_id")
    .select("task_appointment.appointment_id")
    .where("item.job_id", "=", jobId)
    .union(
      database
        .selectFrom("task_appointment")
        .innerJoin("task_job", "task_job.task_id", "task_appointment.task_id")
        .select("task_appointment.appointment_id")
        .where("task_job.job_id", "=", jobId),
    )
    .execute();
  const subjects = [
    jobId,
    ...quotations.map(({ id }) => id),
    ...requests.map(({ id }) => id),
    ...appointments.map(({ appointment_id }) => appointment_id),
  ];
  let reminders = 0;
  for (const subjectId of subjects)
    reminders += await cancelReminders(database as unknown as Kysely<ReminderDatabase>, { subjectId });
  return {
    paymentRequestIds,
    commissionCanceled,
    stockReservationIds: reservations.map(({ stock_reservation_id }) => stock_reservation_id),
    reminders,
  };
}
