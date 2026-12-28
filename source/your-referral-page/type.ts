import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface YourReferralPageProperties {
  screen: PlatformScreen;
  /** The account's own Party (the one linked to it, `readCallerParties`' first). */
  referrerPartyId: string;
  /** The main site's home in the locale (`https://luispiresdecor.com/pt`): each code's link carries the code. */
  linkHome: string;
}
