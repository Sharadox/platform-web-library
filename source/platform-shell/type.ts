import type { ReactNode } from "react";
import type { PlatformArea } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface PlatformShellProperties {
  locale: PlatformLocale;
  /** The areas the account may read, from `platformAreas`. */
  areas: PlatformArea[];
  /** Shown above the areas on every page, such as the running timer (`TimerBar`). */
  top?: ReactNode;
  /** The area's page: its sections (`PlatformSection`), one under another. */
  children: ReactNode;
}
