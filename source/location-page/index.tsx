import type { StockItem, StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import { LocationView } from "@sharadox/platform-web-library/location-view";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { readScreenWays } from "@sharadox/platform-web-library/screen-way-read";
import { STOCK_ACCESS } from "@sharadox/platform-web-library/stock-access";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import type { LocationPageProperties } from "@sharadox/platform-web-library/location-page/type";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/**
 * A storage location's page (`/<locale>/stock/location/<label code>`, what its QR label opens): the shelf found by
 * its label (`storage-location-read`), what is there, and Move Here for an account that may move stock (`stock:write`,
 * reading the catalogue's places with `stock-item-list` only then). A label no shelf has says so.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/stock/location/[code]/page.tsx
 * <LocationPage screen={screen} labelCode={(await params).code} />
 */
export function LocationPage({ screen, labelCode }: LocationPageProperties) {
  const { locale, words, perform } = screen;
  const ways = readScreenWays(screen, { move: STOCK_ACCESS.move });
  // The place only for an account that may read it (stock, or receiving goods): otherwise hidden, never asked.
  const seen = screen.mayRead?.("storage-location-read") ?? Promise.resolve(true);
  const location = readAllowed(
    seen,
    () =>
      screen.read<StorageLocationStock>("storage-location-read", { labelCode }).catch((error: { reason?: string }) => {
        if (error.reason === "storage-location-missing") return null;
        throw error;
      }),
    null,
  );
  const stockItems = ways.then((way) =>
    way.move ? screen.read<{ items: StockItem[] }>("stock-item-list", { limit: 100 }).then((page) => page.items) : [],
  );
  return (
    <>
      <PageFollower />
      <MayShow allowed={seen} loading={say(PLATFORM_WORDS.common.loading, locale)}>
        <PlatformSection
          id="location"
          title={say(STOCK_AREA_WORDS.section.location, locale)}
          description={null}
          hideTitle
          loading={say(PLATFORM_WORDS.common.loading, locale)}
          unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
        >
          <LocationView
            locale={locale}
            words={words}
            location={location}
            stockItems={stockItems}
            mayMove={ways.then((way) => way.move)}
            perform={perform}
          />
        </PlatformSection>
      </MayShow>
    </>
  );
}
