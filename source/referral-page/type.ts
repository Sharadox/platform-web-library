import type { CommissionPayoutKind, ReferralTerms } from "@sharadox/referral-web-library/referral/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ReferralPageProperties {
  screen: PlatformScreen;
  /** The company's currency (`EUR`). */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`). */
  today: string;
  /** The main site's home in the locale (`https://luispiresdecor.com/pt`): each code's link carries the code. */
  linkHome: string;
  /** A new code's starting values (the company's `referral` defaults). */
  defaults?: ReferralTerms;
  /** How payouts may pay (the company's `referral.payoutKinds`; both unless told). */
  payoutKinds?: readonly CommissionPayoutKind[];
}
