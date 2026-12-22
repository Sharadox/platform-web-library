import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface LeadAddViewProperties {
  locale: PlatformLocale;
  /** Whether the account may add leads (`lead:create`), on its way: without, no Add Lead. */
  allowed: Promise<boolean>;
  /** The site's server action (`lead-create`). */
  perform: PlatformPerform;
}
