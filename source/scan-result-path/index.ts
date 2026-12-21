import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The page a scanned or typed code opens (`ScanResultPage`): `/<locale>/s/<code>`, where a label's own address
 * (`/s/<code>`) leads once the site adds the locale.
 *
 * @example
 * router.push(scanResultPath("en", "7K3MQXZ9")); // "/en/s/7K3MQXZ9"
 */
export function scanResultPath(locale: PlatformLocale, code: string): string {
  return `/${locale}/s/${encodeURIComponent(code)}`;
}
