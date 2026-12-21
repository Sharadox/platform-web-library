import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The job a payment request belongs to (`job_payment_request`), or null for a request of no job.
 *
 * @example
 * const jobId = await readPaymentRequestJob(transaction, paymentRequestId);
 */
export async function readPaymentRequestJob(
  database: Kysely<PlatformDatabase>,
  paymentRequestId: string,
): Promise<string | null> {
  const row = await database
    .selectFrom("job_payment_request")
    .select("job_id")
    .where("payment_request_id", "=", paymentRequestId)
    .executeTakeFirst();
  return row?.job_id ?? null;
}
