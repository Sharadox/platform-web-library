import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { ToOrderLine } from "@sharadox/platform-web-library/to-order-line/type";

export interface ToOrderListProperties {
  locale: PlatformLocale;
  /** What to order (`toOrderLines`, and the jobs' materials not ordered yet). */
  lines: readonly ToOrderLine[];
  /** A supplier's name, by party id. */
  supplierName: (supplierPartyId: string) => string;
  perform: PlatformPerform;
}
