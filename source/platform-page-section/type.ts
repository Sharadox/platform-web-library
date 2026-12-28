import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * One section of an area's page, for its side menu: its key (the section's element id) and its words in every
 * language. The site gives them, in the reader's language, to `platformAreas({ sections })`.
 */
export interface PlatformPageSection {
  key: string;
  label: PlatformText;
  /** What the section is, under its title, in plain words (the owner's rule: every section says what it is). */
  text: PlatformText;
}
