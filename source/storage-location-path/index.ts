import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * A storage location's page (its shelf on the map of shelves), by the code its QR label carries: unique in every
 * warehouse, where a location's own code (`F-03`) is unique only in its own.
 *
 * @example
 * storageLocationPath("en", "7K3MQXZ9"); // "/en/stock/location/7K3MQXZ9"
 */
export function storageLocationPath(locale: PlatformLocale, labelCode: string): string {
  return `/${locale}/stock/location/${encodeURIComponent(labelCode)}`;
}
