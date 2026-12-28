import type { Party } from "@sharadox/party-web-library/party/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientDetailViewProperties {
  locale: PlatformLocale;
  /** The party (`party-read`), on its way. */
  party: Promise<Party>;
  /** The site's server action (`party-update`). */
  perform: PlatformPerform;
}
