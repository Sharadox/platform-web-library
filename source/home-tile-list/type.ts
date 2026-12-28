import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One figure of a home: its words, a line about it, its value (null: the account can't see it), where it leads. */
export interface HomeTile {
  key: string;
  label: string;
  note?: string;
  /** Already written ("12", "100+", "€1,250.00"), on its way; null leaves the tile out. */
  value: Promise<string | null>;
  href: string;
}

export interface HomeTileListProperties {
  locale: PlatformLocale;
  /** What the figures are, read aloud. */
  label: string;
  tiles: readonly HomeTile[];
  /** `figure`: large figures side by side (the business at a glance); `row`: one line each (what needs action). */
  look: "figure" | "row";
}
