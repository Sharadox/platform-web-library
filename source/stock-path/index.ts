import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Where the Stock area's own pages are: a storage location's (found by its label's code, what its QR code opens) and
 * a warehouse's label sheet.
 *
 * @example
 * STOCK_PATH.location("pt", "7K3M9QXZ"); // "/pt/stock/location/7K3M9QXZ"
 */
export const STOCK_PATH = {
  location: (locale: PlatformLocale, labelCode: string) => `/${locale}/stock/location/${labelCode}`,
  label: (locale: PlatformLocale, warehouseId: string) => `/${locale}/stock/label/${warehouseId}`,
} as const;
