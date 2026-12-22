import type { Kysely } from "kysely";
import { adjustCommission } from "@sharadox/referral-web-library/commission-adjust";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import { readJobCommissionBase } from "@sharadox/platform-web-library/job-commission-base";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * After a refund on a referred job, its commission follows the money that stayed: recomputed on
 * `readJobCommissionBase` (the net less the refunds' net share), pending or already earned (referral-web-library's
 * `adjustCommission`). A commission in a payout, paid or canceled stays as it is (the difference is settled by hand),
 * and a job without one has nothing to do. Answers whether the commission changed.
 *
 * @example
 * await adjustJobCommission(transaction, jobId, flow); // on refund-succeeded
 */
export async function adjustJobCommission(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  flow: Pick<PlatformFlow, "options">,
): Promise<boolean> {
  const link = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", jobId)
    .executeTakeFirst();
  if (!link) return false;
  const referral = database as unknown as Kysely<ReferralDatabase>;
  const { options } = flow;
  const commission = await readCommission(referral, { commissionId: link.commission_id }, options.referral);
  if (commission.state !== "pending" && commission.state !== "earned") return false;
  const baseAmount = await readJobCommissionBase(database, jobId, flow);
  const adjusted = await adjustCommission(referral, { commissionId: commission.id, baseAmount }, options.referral);
  return (
    adjusted.amount.amount !== commission.amount.amount || adjusted.baseAmount.amount !== commission.baseAmount.amount
  );
}
