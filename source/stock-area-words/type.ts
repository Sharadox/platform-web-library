import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** One section of an area's page: its element id and its side menu's words. */
export interface AreaSection {
  key: string;
  label: PlatformText;
}
