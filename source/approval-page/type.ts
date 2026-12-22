import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ApprovalPageProperties {
  screen: PlatformScreen;
  /** The approval's id, from the route (`/<locale>/approval/<id>`). */
  approvalId: string;
  /** The site's sign-in page, coming back here. */
  signInHref?: string;
}
