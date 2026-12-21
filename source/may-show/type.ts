import type { ReactNode } from "react";

export interface MayShowProperties {
  /** Whether the account may see it (`readScreenWays`' answer, or `screen.may`), or its promise. */
  allowed: Promise<boolean> | boolean;
  children: ReactNode;
}
