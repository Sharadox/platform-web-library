import type { ReactNode } from "react";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";

/** What `useIdentityConfirm` gives a screen. */
export interface IdentityConfirm {
  /** The dialog, to draw once in the screen (closed until an action asks). */
  dialog: ReactNode;
  /**
   * Runs an action; refused for a fresh Authentication (`authentication`), it asks to confirm it's you and runs it
   * again on Try Again, until it is done, refused otherwise, or canceled (then that refusal is the answer).
   */
  confirming: (run: () => Promise<PlatformScreenAnswer>) => Promise<PlatformScreenAnswer>;
}
