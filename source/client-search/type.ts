import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientSearchProperties {
  locale: PlatformLocale;
  /** The search the page is narrowed by now (`?search=`). */
  search?: string;
}
