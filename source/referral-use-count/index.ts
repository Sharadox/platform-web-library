import type { Kysely } from "kysely";
import type { PlatformOwnDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * How many jobs a referral code referred (the platform's `job_referral` rows): referral-web-library's `countUses`, so
 * a code's use limit counts the jobs it was set on.
 *
 * @example
 * const options: ReferralOptions = { …, countUses: countReferralUses };
 */
export async function countReferralUses<Schema>(transaction: Kysely<Schema>, referralCodeId: string): Promise<number> {
  const database = transaction as unknown as Kysely<PlatformOwnDatabase>;
  const { count } = await database
    .selectFrom("job_referral")
    .select((expression) => expression.fn.countAll<string>().as("count"))
    .where("referral_code_id", "=", referralCodeId)
    .executeTakeFirstOrThrow();
  return Number(count);
}
