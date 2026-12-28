import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformClosure } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** One section of a job's (or an item's) page: its key, its words, and the way it needs, when it needs one. */
export interface JobPageSection {
  key: string;
  label: PlatformText;
  /** What the section is, under its title, in plain words (the owner's rule: every section says what it is). */
  text: PlatformText;
  /** Shown only to an account that may (`readPlatformWays`); every account that reads the job otherwise. */
  requires?: { action: string; way: Way };
}

export interface JobPageProperties {
  screen: PlatformScreen;
  /** The job's id, from the route (`/<locale>/job/<jobId>`); the page shows its number. */
  jobId: string;
  /** The company's currency (`configuration.company.currency`). */
  currency: string;
  /** How many days a new quotation is valid (`configuration.quotation.validityDays`). */
  validityDays: number;
  /** The company's time zone (`configuration.company.timeZone`), for the visits' times; UTC unless told. */
  timeZone?: string;
  /** The company's closures (`configuration.scheduling.closures`): a payment requested by hand is due by default on
   * the first open day; none unless told. */
  closures?: readonly PlatformClosure[];
}
