import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface LocationPageProperties {
  screen: PlatformScreen;
  /** The location's label code, from the path (`/<locale>/stock/location/<label code>`, what its QR code opens). */
  labelCode: string;
}
