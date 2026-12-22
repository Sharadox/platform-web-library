import type { SelectOption } from "@sharadox/interface-web-library/select/type";
import type { ReferralCode, ReferralTerms } from "@sharadox/referral-web-library/referral/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What the account may do on codes (`referral:create` Add Code, `referral:write` Edit, Disable and Enable). */
export interface ReferralCodeLedgerAllowed {
  create: boolean;
  write: boolean;
}

export interface ReferralCodeLedgerProperties {
  locale: PlatformLocale;
  /** The company's currency. */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`). */
  today: string;
  perform: PlatformPerform;
  codes: Promise<readonly ReferralCode[]>;
  /** The referrers (Parties with the referrer role) to name codes by and choose from. */
  referrers: Promise<readonly SelectOption[]>;
  allowed: Promise<ReferralCodeLedgerAllowed>;
  /** The main site's home in the locale (`https://luispiresdecor.com/pt`): each code's link carries the code. */
  linkHome: string;
  /** A new code's starting values (the company's `referral` defaults). */
  defaults?: ReferralTerms;
}
