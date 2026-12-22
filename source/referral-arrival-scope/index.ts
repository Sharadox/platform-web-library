import { ownThing } from "@sharadox/platform-web-library/platform-scope";
import type { PlatformScope } from "@sharadox/platform-web-library/platform-operation/type";

type Fields = Record<string, unknown>;

/**
 * Staff set a job's referral code: a coupon the client gave them stays a `coupon` (said as such: `arrival: "coupon"`);
 * anything else, nothing said or a remembered `link` only a visitor's browser has, arrives as set by hand (`manual`).
 *
 * @example
 * { action: "referral", way: "write", scope: staffReferralArrival() } // job-referral-set
 */
export function staffReferralArrival<Input>(): PlatformScope<Input> {
  return {
    name: "own",
    apply: async (_database, input) =>
      ({ ...(input as Fields), arrival: (input as Fields).arrival === "coupon" ? "coupon" : "manual" }) as Input,
  };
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
