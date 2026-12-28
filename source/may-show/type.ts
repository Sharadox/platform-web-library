import type { ReactNode } from "react";

export interface MayShowProperties {
  /** Whether the account may see it (`readScreenWays`' answer, or `screen.may`), or its promise. */
  allowed: Promise<boolean> | boolean;
  /** Read aloud while it is not yet known ("Loading…"); nothing shows meanwhile. */
  loading: string;
  children: ReactNode;
}
