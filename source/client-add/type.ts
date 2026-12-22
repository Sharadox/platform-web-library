import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientAddProperties {
  locale: PlatformLocale;
  /** Whether the account may add a client, a supplier or a referrer, on its way: without, no Add button. */
  allowed: Promise<boolean>;
  /** The site's server action (`party-create`). */
  perform: PlatformPerform;
}
