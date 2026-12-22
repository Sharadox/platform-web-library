import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartyRole, PartySummary } from "@sharadox/party-web-library/party/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface PartyListViewProperties {
  locale: PlatformLocale;
  /** The parties of this role the list holds. */
  role: PartyRole;
  /** What the table holds ("Suppliers"). */
  caption: string;
  /** Whether the account may read them, on its way. */
  allowed: Promise<boolean>;
  /** The first page (`party-list`), on its way; an empty page when the account may not read them. */
  parties: Promise<Page<PartySummary>>;
  /** The search the list is narrowed by (a name, an email, a tax number). */
  search?: string;
  /** The site's server action: reads the next pages. */
  perform: PlatformPerform;
}
