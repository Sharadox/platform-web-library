import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Where a warehouse's label sheet is (Print Labels on the Stock page).
 *
 * @example
 * warehouseLabelPath("pt", warehouseId); // "/pt/stock/label/<warehouse id>"
 */
export function warehouseLabelPath(locale: PlatformLocale, warehouseId: string): string {
  return `/${locale}/stock/label/${encodeURIComponent(warehouseId)}`;
}
