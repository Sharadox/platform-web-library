import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface StockPageProperties {
  screen: PlatformScreen;
  /** What unit costs are in (ISO 4217, `EUR` unless told), for the items' suppliers and new orders' lines. */
  currency?: string;
}
