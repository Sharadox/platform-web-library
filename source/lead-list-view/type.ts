import type { Page } from "@sharadox/interface-web-library/page/type";
import type { LeadView } from "@sharadox/lead-web-library/lead-card/type";
import type { LeadState } from "@sharadox/lead-web-library/lead-query/type";
import type { LeadRequestNames } from "@sharadox/platform-web-library/lead-request-name-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface LeadListViewProperties {
  locale: PlatformLocale;
  /** The state whose leads it shows. */
  state: LeadState;
  /** The company's time zone (`Europe/Lisbon`): follow-ups are typed and shown in it. */
  timeZone: string;
  /** The page's time (the injected clock). */
  now: Date;
  /** The first page (`lead-list` of the state, with the Parties' names), on its way. */
  leads: Promise<Page<LeadView>>;
  /** Whether the account may change leads (`lead:write`), on its way: without, no buttons. */
  writable: Promise<boolean>;
  /** Whether it may also make the client and the job Make a Quotation needs, on its way. */
  quotable: Promise<boolean>;
  /** The site's server action. */
  perform: PlatformPerform;
  /** The leads' requests named in the locale (`readLeadRequestNames`), for the pages read in the browser. */
  requests?: LeadRequestNames;
}
