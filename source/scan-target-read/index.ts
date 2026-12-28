import { normalizeLabelCode } from "@sharadox/work-web-library/item-label-read";
import type { StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import type { ScanTarget } from "@sharadox/platform-web-library/scan-target-read/type";

/**
 * What a scanned or typed code names, through the registry: an item by its label (`item-label-read`, which reads
 * the code whatever its case, spaces or hyphens), else a storage location by its label (`storage-location-read`
 * with `labelCode`), both asked at once; nothing when neither is there or the person may read neither. On the
 * server: a route may await it to answer a location with a 307 to its page.
 *
 * @example
 * const target = await readScanTarget(screen, code);
 * if (target.kind === "location") redirect(storageLocationPath(locale, target.location.labelCode));
 */
export async function readScanTarget(screen: PlatformScreen, code: string): Promise<ScanTarget> {
  const labelCode = normalizeLabelCode(code);
  const [item, location] = await Promise.all([
    // Each only for an account that may read it (never a refusal asked): a piece, or a place in stock.
    readReached<Item | null>(screen, "item-label-read", { code }, null).catch(() => null),
    labelCode
      ? readReached<StorageLocationStock | null>(screen, "storage-location-read", { labelCode }, null).catch(() => null)
      : null,
  ]);
  if (item) return { kind: "item", item };
  if (location) return { kind: "location", location };
  return { kind: "none", code };
}
