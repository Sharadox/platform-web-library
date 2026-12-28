import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobAddProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** Whether the account may create jobs (`screen.may("job", "create")`): Add Job is disabled otherwise. */
  allowed: Promise<boolean>;
}
