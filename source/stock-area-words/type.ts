import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** One section of an area's page: its element id and its side menu's words. */
export interface AreaSection {
  key: string;
  label: PlatformText;
  /** What the section is, under its title, in plain words (the owner's rule: every section says what it is). */
  text: PlatformText;
}
