import type { Way } from "@sharadox/account-web-library/way/type";
import type { CommandSearchResult } from "@sharadox/interface-web-library/command-search/type";
import type { PlatformAreaKey } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** An action the search offers ("Add Job"): its words, the way it needs, and the area that does it. */
export interface PlatformSearchAction {
  key: string;
  label: PlatformText;
  action: string;
  way: Way;
  /** The area's path segment (`job` → `/<locale>/job`). */
  segment: string;
  icon: CommandSearchResult["icon"];
}

/** What the search's groups are about, in order. */
export type PlatformSearchGroupKey = "action" | "job" | "party" | "lead" | "material" | "document";

/** The areas a search group belongs to (for its words). */
export type PlatformSearchArea = PlatformAreaKey;
