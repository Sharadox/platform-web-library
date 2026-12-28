import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface QuotationPageProperties {
  screen: PlatformScreen;
  /** The quotation's id, from the route (`/<locale>/quotation/<id>`). */
  quotationId: string;
  /** The site's sign-in page, coming back here (with the visitor's email when the site knows it). */
  signInHref?: string;
  /** The site's terms page, for a quotation sent without terms of its own. */
  termsHref?: string;
}
