import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface PlatformWelcomePageProperties {
  locale: PlatformLocale;
  /** The site's sign-in page (the account site's, coming back to the platform with `?return=`). */
  signInHref: string;
}
