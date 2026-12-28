import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { WorkConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What every part of the work's configuration on the Configuration area takes. */
export interface WorkConfigurationViewProperties {
  locale: PlatformLocale;
  /** The configuration's identifier words in the locale (`screen.words`). */
  words: IdentifierWords;
  /** The work's configuration (`configuration-read`), on its way; null when the account may not read it. */
  configuration: Promise<WorkConfiguration | null>;
  /** Whether the account may change it (`configuration:write`), on its way: without, read-only. */
  writable: Promise<boolean>;
  /** The site's server action (`configuration-update`). */
  perform: PlatformPerform;
}

export interface ItemTypeViewProperties extends WorkConfigurationViewProperties {
  /** The company's currency (`EUR`). */
  currency: string;
}
