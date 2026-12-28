import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface WarehouseLabelPageProperties {
  screen: PlatformScreen;
  /** The warehouse, from the path (`/<locale>/stock/label/<warehouse id>`). */
  warehouseId: string;
}
