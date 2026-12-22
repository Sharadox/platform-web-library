import { ownThing } from "@sharadox/platform-web-library/platform-scope";
import type { PlatformScope } from "@sharadox/platform-web-library/platform-operation/type";

type Fields = Record<string, unknown>;

/**
 * Staff set a job's referral code by hand: whatever the input says, it arrives as `manual` (who calls is never input).
 *
 * @example
 * { action: "referral", way: "write", scope: staffReferralArrival() } // job-referral-set
 */
export function staffReferralArrival<Input>(): PlatformScope<Input> {
  return { name: "own", apply: async (_database, input) => ({ ...(input as Fields), arrival: "manual" }) as Input };
}

/**
 * A client sets the code on their own job (`ownThing("job", "jobId")`), typed (`coupon`, the default) or from a
 * remembered link (`link`), never as staff do (`manual`).
 *
 * @example
 * { action: "own-work", way: "write", scope: clientReferralArrival() } // job-referral-set
 */
export function clientReferralArrival<Input>(): PlatformScope<Input> {
  const own = ownThing<Input>("job", "jobId");
  return {
    name: "own",
    apply: async (database, input, caller) =>
      (input as Fields).arrival === "manual" ? null : own.apply(database, input, caller),
  };
}
