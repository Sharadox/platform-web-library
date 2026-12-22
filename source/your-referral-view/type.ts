import type { ReferralCode, ReferrerSummary } from "@sharadox/referral-web-library/referral/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface YourReferralViewProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The referrer's own Party (the one linked to the account). */
  referrerPartyId: string;
  codes: Promise<readonly ReferralCode[]>;
  summary: Promise<ReferrerSummary>;
  /** The main site's home in the locale: each code's link carries the code. */
  linkHome: string;
  /** Whether the account may make its own code at once (`own-referral:create`, the company's self-service). */
  allowed: Promise<{ ask: boolean }>;
}
