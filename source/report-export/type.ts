import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ReportExportProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** Today in the company's time zone (`yyyy-mm-dd`): the months offered are the last 24, the one before it chosen. */
  today: string;
  /** The jobs whose profit Download Profit exports (those the profit table shows), at most 100. */
  jobIds: Promise<readonly string[]>;
  /** Whether the account may export (`report:read` and `price:read`: the files hold prices). */
  allowed: Promise<boolean>;
  /** Saves a file's text (a download in the browser unless told). */
  save?: (fileName: string, text: string) => void;
}
