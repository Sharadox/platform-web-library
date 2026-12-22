import type { ReactNode } from "react";

export interface AllowedContentProperties {
  /** Whether the account may read it (`screen.may(action, way)`, on its way). */
  allowed: Promise<boolean>;
  /** Said in its place when it may not. */
  notice: string;
  children: ReactNode;
}
