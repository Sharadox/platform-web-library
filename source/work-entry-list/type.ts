import type { StatusTone } from "@sharadox/interface-web-library/status-badge/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One thing of the client's on its card: a job, a quotation, a payment to make, an approval, a document. */
export interface WorkEntry {
  /** Unique in its list. */
  key: string;
  /** Its name in Title Case ("Quotation Q-2027-0001"). */
  title: string;
  /** Where its button leads (its page, or a PDF); none: no button (a visit already settled). */
  href?: string;
  /** Its state as a badge, in the client's words. */
  state?: { text: string; tone: StatusTone };
  /** Lines under the title ("Valid until 4 January 2027"). */
  details?: readonly string[];
  /** Its amount, already written ("€1,250.00"); none when it has none. */
  amount?: string;
  /** The button's words: Open unless told ("Pay", "Review", "Download PDF"). */
  action?: string;
  /** The main thing to do on the page: the button filled. */
  primary?: boolean;
}

export interface WorkEntryListProperties {
  locale: PlatformLocale;
  /** The entries, on their way. */
  entries: Promise<readonly WorkEntry[]>;
  /** What the list is, read aloud. */
  label: string;
  /** What an empty list says. */
  empty: { title: string; text: string };
}
