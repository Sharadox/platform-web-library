import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What the account may export (`invoice:read` the SAF-T and the documents, `payment:read` the payments). */
export interface FinanceExportAllowed {
  saft: boolean;
  documents: boolean;
  payments: boolean;
}

export interface FinanceExportProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** Today in the company's time zone (`yyyy-mm-dd`): the months offered are the last 24, the one before it chosen. */
  today: string;
  allowed: Promise<FinanceExportAllowed>;
  /** Saves a file's text (a download in the browser unless told). */
  save?: (fileName: string, text: string) => void;
  /** Opens the provider's SAF-T address (`window.location.assign` unless told). */
  navigate?: (url: string) => void;
}
