"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useMemo } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StorageLocationCard } from "@sharadox/stock-web-library/storage-location-card";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { stockHandlers } from "@sharadox/platform-web-library/stock-handler";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import type { LocationViewProperties } from "@sharadox/platform-web-library/location-view/type";

/** The card once the location and the account's ways are in. */
function LoadedView({ locale, words, location, stockItems, mayMove, perform, children }: LocationViewProperties) {
  const router = useRouter();
  const handlers = useMemo(() => stockHandlers(perform, () => router.refresh()), [perform, router]);
  const found = use(location);
  const moves = use(mayMove);
  const items = use(stockItems);
  if (!found)
    return (
      <Card>
        <EmptyState
          icon="qr-code"
          title={say(STOCK_AREA_WORDS.location.missing, locale)}
          description={say(STOCK_AREA_WORDS.location.missingText, locale)}
        />
      </Card>
    );
  return (
    <StorageLocationCard
      locale={locale}
      location={found}
      warehouseName={configurationWord(words, "warehouse")}
      {...(moves && { stockItems: items, onTransfer: handlers.transfer })}
    >
      {children}
    </StorageLocationCard>
  );
}

/**
 * A storage location's page, opened from its QR label: stock-web-library's card (the warehouse and code, named by the
 * configuration, and every item there with how much), Move Here for an account that may move stock (`stock:write`,
 * through `stock-movement-create`), and the platform's own pieces about it below. A label no shelf has says so.
 *
 * @example
 * <LocationView locale="en" words={screen.words} location={location} stockItems={items} mayMove={ways.then((way) => way.move)} perform={screen.perform} />
 */
export function LocationView(properties: LocationViewProperties) {
  return (
    <Suspense
      fallback={
        <Card>
          <Skeleton label={say(PLATFORM_WORDS.common.loading, properties.locale)} shape="card" />
        </Card>
      }
    >
      <LoadedView {...properties} />
    </Suspense>
  );
}
