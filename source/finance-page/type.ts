import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface FinancePageProperties {
  screen: PlatformScreen;
  /** The company's currency (`EUR`). */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`). */
  today: string;
  /**
   * The company's time zone (an IANA name, `Europe/Lisbon`): the payments' days are written on its clock, the same on
   * the server and in the browser (else hydration fails); `UTC` unless told.
   */
  timeZone?: string;
}
