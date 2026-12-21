import type { DocumentHeaderLine } from "@sharadox/platform-web-library/document-header/type";
import type { PlatformBranding } from "@sharadox/platform-web-library/platform-configuration/type";

/** The company as every document writes it: its name and logo, the company block's lines and the legal footer. */
export interface DocumentCompany {
  name: string;
  logo?: PlatformBranding["logo"];
  lines: DocumentHeaderLine[];
  /** The legal name, registered office and tax number, then the registry and share capital (two lines), as the law asks of a company's documents. */
  footer: string;
}
