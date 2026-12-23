import type { PartyRole } from "@sharadox/party-web-library/party/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientAddProperties {
  locale: PlatformLocale;
  /** The roles the account may add a party with (client, supplier, referrer), on their way: one Add button each. */
  roles: Promise<readonly PartyRole[]>;
  /** The site's server action (`party-create`). */
  perform: PlatformPerform;
}
