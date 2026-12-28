import type { ReactNode } from "react";
import type { CommandSearchGroup } from "@sharadox/interface-web-library/command-search/type";
import type { PlatformArea } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface PlatformShellProperties {
  locale: PlatformLocale;
  /** The areas the account may read, from `platformAreas`. */
  areas: PlatformArea[];
  /** Shown above the areas on every page, such as the running timer (`TimerBar`). */
  top?: ReactNode;
  /**
   * Finds what the search names (the site's server action calling `searchPlatform` with the session's Access): jobs,
   * clients, leads, materials, documents and actions this account may see. Without it, no search.
   */
  search?: (query: string) => Promise<readonly CommandSearchGroup[]>;
  /** What the search offers before anything is typed (`platformSearchSuggestions`: the actions this account may do). */
  suggestions?: readonly CommandSearchGroup[];
  /** The area's page: its sections (`PlatformSection`), one under another. */
  children: ReactNode;
}
