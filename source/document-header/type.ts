import type { PlatformBranding } from "@sharadox/platform-web-library/platform-configuration/type";

/** One line of the company block: a bold label, a middle dot, the value. */
export interface DocumentHeaderLine {
  label: string;
  value: string;
}

export interface DocumentHeaderProperties {
  logo?: PlatformBranding["logo"];
  /** The company's name, written where there is no logo. */
  name: string;
  lines: readonly DocumentHeaderLine[];
}
