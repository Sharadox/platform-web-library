import type { Party } from "@sharadox/party-web-library/party/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientAccountViewProperties {
  locale: PlatformLocale;
  /** The party (`party-read`), on its way. */
  party: Promise<Party>;
  /** Whether the account may change the party (link and unlink), on its way: without, the card is read-only. */
  writable: Promise<boolean>;
  /** The site's server action (`party-link`, `party-unlink`). */
  perform: PlatformPerform;
}
