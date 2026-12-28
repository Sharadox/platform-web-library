import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** One section of a page, the place its area's side menu glides to: its element id and its words. */
export interface ScreenSection {
  key: string;
  label: PlatformText;
  /** What the section is, under its title, in plain words (the owner's rule: every section says what it is). */
  text: PlatformText;
}

/** A page's sections in the reader's language, as `platformAreas({ sections })` takes them. */
export type ScreenSectionsSay = (
  sections: readonly ScreenSection[],
  locale: PlatformLocale,
) => {
  key: string;
  label: string;
}[];
