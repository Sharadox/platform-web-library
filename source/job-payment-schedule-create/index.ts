import type { Kysely } from "kysely";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import { zonedParts, zonedTime } from "@sharadox/time-web-library/zoned-time";
import { createScheduledPaymentRequests } from "@sharadox/payment-web-library/payment-request-schedule";
import { updatePaymentRequest } from "@sharadox/payment-web-library/payment-request-update";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { readPaymentScheduleSteps } from "@sharadox/platform-web-library/payment-schedule-step-read";
import { sendJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-send";
import { readOpenMoment } from "@sharadox/platform-web-library/open-moment-read";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Makes an accepted job's payment requests from the company's schedule (`readPaymentScheduleSteps`): each step's
 * share of the job's total (`calculateJobTotals`, what the client pays), split to the cent, with its step and gate,
 * the client paying, each linked to the job (`job_payment_request`); then sends those due at acceptance (due today)
 * and makes the others, still drafts, due on the first open day after today (`readOpenMoment`, skipping closures).
 * A job that has requests already, a total of zero or a company without a schedule gets none. Answers the new requests' ids.
 *
 * @example
 * const [depositId, remainingId] = await createJobPaymentSchedule(transaction, jobId, flow);
 */
export async function createJobPaymentSchedule(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  flow: Pick<PlatformFlow, "server" | "options">,
): Promise<string[]> {
  const { server, options } = flow;
  const existing = await database
    .selectFrom("job_payment_request")
    .select("id")
    .where("job_id", "=", jobId)
    .executeTakeFirst();
  if (existing) return [];
  const { total } = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, jobId, options.work);
  if (total.amount === 0) return [];
  const { client_party_id: payerPartyId } = await database
    .selectFrom("job")
    .select("client_party_id")
    .where("id", "=", jobId)
    .executeTakeFirstOrThrow();
  const steps = await readPaymentScheduleSteps(database, server.configuration);
  if (steps.length === 0) return [];
  const requests = await createScheduledPaymentRequests(
    database as unknown as Kysely<PaymentDatabase>,
    { payerPartyId, total, steps, dueDate: readPlatformToday(server) },
    options.payment,
  );
  await database
    .insertInto("job_payment_request")
    .values(requests.map((request) => ({ job_id: jobId, payment_request_id: request.id })))
    .execute();
  const sent = new Set(await sendJobPaymentRequests(database, { jobId, moment: "acceptance" }, flow));
  // The drafts wait for a later moment: due on the first open day after today until they are sent (which moves a
  // day already past to that day), never today nor inside a closure.
  const { timeZone } = server.configuration.company;
  const tomorrow = new Date(Date.parse(`${readPlatformToday(server)}T12:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);
  const open = zonedParts(
    readOpenMoment(zonedTime(tomorrow, "12:00", timeZone), server.configuration.scheduling.closures ?? [], timeZone),
    timeZone,
  ).date;
  for (const request of requests.filter(({ id }) => !sent.has(id)))
    await updatePaymentRequest(
      database as unknown as Kysely<PaymentDatabase>,
      { paymentRequestId: request.id, dueDate: open },
      options.payment,
    );
  return requests.map((request) => request.id);
}
