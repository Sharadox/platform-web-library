import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import type { ReferralCodeApplied } from "@sharadox/referral-web-library/referral-code-field/type";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkQuotationViewProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The quotation (`quotation-read`), on its way. */
  quotation: Promise<Quotation>;
  /** The code applied to the quotation's job and what it gives (`job-referral-code-read`), on its way; none: the field. */
  referral?: Promise<ReferralCodeApplied | null>;
  /** Where the terms are read when the quotation carries none of its own (the site's terms page). */
  termsHref?: string;
  /** How document numbers are written (`PlatformScreen`'s `numberingStyle`): their full names unless told. */
  numberingStyle?: NumberingStyle;
}
