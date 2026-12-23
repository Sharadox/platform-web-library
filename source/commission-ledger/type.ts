import type { SelectOption } from "@sharadox/interface-web-library/select/type";
import type { Commission, CommissionPayoutKind } from "@sharadox/referral-web-library/referral/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What the account may do on commissions (`referral:write`: Pay Selected, Cancel Commission). */
export interface CommissionLedgerAllowed {
  payout: boolean;
  cancel: boolean;
}

export interface CommissionLedgerProperties {
  locale: PlatformLocale;
  commissions: Promise<readonly Commission[]>;
  /** Staff: the referrers, to name each commission by; left out on a referrer's own page. */
  referrers?: Promise<readonly SelectOption[]>;
  /** Staff: the site's server action and what the account may do; left out, no actions. */
  perform?: PlatformPerform;
  allowed?: Promise<CommissionLedgerAllowed>;
  /** How payouts may pay (the company's `referral.payoutKinds`). */
  payoutKinds?: readonly CommissionPayoutKind[];
  /** Under a section heading that already names it (the Referrals page): no heading of its own. */
  hideTitle?: boolean;
}
