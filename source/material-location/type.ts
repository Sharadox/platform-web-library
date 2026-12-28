import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Where a material is: bought for the task and `pending`, `partly-arrived` or `arrived` (its supplier order line's
 * state), or taken from stock, `in-stock` or `short` (less free stock than the task needs).
 */
export type MaterialArrival = "pending" | "partly-arrived" | "arrived" | "in-stock" | "short";

export interface MaterialLocationProperties {
  locale: PlatformLocale;
  /** The material's name ("Linen Fabric, Natural"). */
  name: string;
  /** How much the task needs, written with its unit ("6 m"). */
  quantity?: string;
  state: MaterialArrival;
  /** When it is expected (`yyyy-mm-dd`), for one not arrived yet. */
  expectedOn?: string | null;
  /** The warehouse's name, in the locale ("Workshop"). */
  warehouse?: string | null;
  /** The storage location's code (`F-03`). */
  code?: string | null;
  /** The location's page (`storageLocationPath`): with it, a "Show on Map of Shelves" link. */
  href?: string | null;
  className?: string;
}
