import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ReportPageProperties {
  screen: PlatformScreen;
  /** The company's currency (`EUR`). */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`, `readPlatformToday`): the exports' months end with its month. */
  today: string;
}
