import type { ReactNode } from "react";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What the job list's sections show: the search (once typed), the clients it names, and the chips on. */
export interface JobListFilterValue {
  /** The search, a moment after the last key (empty: every job). */
  search: string;
  /** The clients whose names or emails match the search (`party-list`, the first five). */
  clientPartyIds: readonly string[];
  /** Only jobs with a deadline. */
  deadline: boolean;
  /** Only jobs with a priority. */
  priority: boolean;
  /** The rows' density, remembered on this browser (Compact Rows). */
  density: "comfortable" | "compact";
}

export interface JobListFilterProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** Beside the filters (Add Job). */
  add?: ReactNode;
  /** Before the search (the stage select). */
  stage?: ReactNode;
  /** The page's sections, which read the filter (`useJobListFilter`). */
  children: ReactNode;
}
