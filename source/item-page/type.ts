import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ItemPageProperties {
  screen: PlatformScreen;
  /** The job's id, from the route (`/<locale>/job/<jobId>/item/<itemId>`). */
  jobId: string;
  /** The item's id, from the route. */
  itemId: string;
  /** The company's currency. */
  currency: string;
  /** The platform's own address (`https://platform.example.com`), which the label's QR code leads to. */
  siteAddress: string;
}
