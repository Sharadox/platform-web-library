import type { PlatformAreaKey } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface HomeDestinationOptions {
  locale: PlatformLocale;
  /** The areas the site has pages for (its `BUILT_AREAS`); every area when left out. */
  areas?: Iterable<PlatformAreaKey>;
}
