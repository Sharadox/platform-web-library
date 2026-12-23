import type { SelectOption } from "@sharadox/interface-web-library/select/type";
import type { CommissionPayout } from "@sharadox/referral-web-library/referral/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What the account may do on payouts (`referral:write` Mark Paid, `referral:delete` Delete Payout). */
export interface PayoutLedgerAllowed {
  write: boolean;
  delete: boolean;
}

export interface PayoutLedgerProperties {
  locale: PlatformLocale;
  payouts: Promise<readonly CommissionPayout[]>;
  /** Staff: the referrers, to name each payout by; left out on a referrer's own page. */
  referrers?: Promise<readonly SelectOption[]>;
  /** Staff: the site's server action and what the account may do; left out, no actions. */
  perform?: PlatformPerform;
  allowed?: Promise<PayoutLedgerAllowed>;
  /** Under a section heading that already names it (the Referrals page): no heading of its own. */
  hideTitle?: boolean;
}
