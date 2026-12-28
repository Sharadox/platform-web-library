import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ClientListPageProperties {
  screen: PlatformScreen;
  /** The address's `?search=`: every list narrowed to the parties whose Name, emails or tax number match. */
  search?: string;
}
