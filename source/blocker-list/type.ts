import type { BlockerKind } from "@sharadox/work-web-library/task-state/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** Who reads a blocker: staff (the client named in the third person) or the client (spoken to). */
export type BlockerAudience = "staff" | "client";

/** One thing a task waits for, as the list shows it. */
export interface BlockerLine {
  kind: BlockerKind;
  /** What it waits for, by name: the required task's ("Sewing"), the material's ("Linen Fabric"). */
  subject?: string | null;
  /** A material's: bought from a supplier (the default) or taken from stock that is short. */
  source?: "supplier" | "stock";
  /** When it should stop blocking (`yyyy-mm-dd`), when known. */
  expectedOn?: string | null;
}

export interface BlockerListProperties {
  locale: PlatformLocale;
  audience: BlockerAudience;
  blockers: readonly BlockerLine[];
  /** The list's name, read aloud ("What It Waits For" unless told). */
  label?: string;
  className?: string;
}
