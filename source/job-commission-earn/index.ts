import type { Kysely } from "kysely";
import { earnCommission } from "@sharadox/referral-web-library/commission-earn";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Earns a job's pending commission (the job reached the company's `referral.earnedWhen`). Nothing happens for a job
 * without one, or one already earned, paid or canceled. Answers whether it earned it.
 *
 * @example
 * await earnJobCommission(transaction, jobId, flow);
 */
export async function earnJobCommission(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  { options }: Pick<PlatformFlow, "options">,
): Promise<boolean> {
  const link = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", jobId)
    .executeTakeFirst();
  if (!link) return false;
  const referral = database as unknown as Kysely<ReferralDatabase>;
  const commission = await readCommission(referral, { commissionId: link.commission_id }, options.referral);
  if (commission.state !== "pending") return false;
  await earnCommission(referral, { commissionId: commission.id }, options.referral);
  return true;
}
