"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useMemo } from "react";
import { StockItemSection } from "@sharadox/stock-web-library/stock-item-section";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { stockHandlers } from "@sharadox/platform-web-library/stock-handler";
import { storageLocationPath } from "@sharadox/platform-web-library/storage-location-path";
import type { StockItemViewProperties } from "@sharadox/platform-web-library/stock-item-view/type";

type ViewProperties = Omit<StockItemViewProperties, "locations" | "mayDelete" | "suppliers"> & {
  labelCodes?: ReadonlyMap<string, string>;
  mayDelete: boolean;
  suppliers?: readonly { id: string; name: string }[];
};

/** The section, with links once the locations are known and Delete for an account that may. */
function View({ locale, words, items, perform, labelCodes, mayDelete, suppliers, currency }: ViewProperties) {
  const router = useRouter();
  const handlers = useMemo(() => stockHandlers(perform, () => router.refresh()), [perform, router]);
  return (
    <StockItemSection
      hideTitle
      locale={locale}
      items={items}
      warehouseName={configurationWord(words, "warehouse")}
      {...(labelCodes && {
        locationHref: (place) => storageLocationPath(locale, labelCodes.get(place.storageLocationId)!),
      })}
      {...(suppliers && { suppliers })}
      {...(currency && { currency })}
      onCreate={handlers.createItem}
      onUpdate={handlers.updateItem}
      {...(mayDelete && { onDelete: handlers.deleteItem })}
    />
  );
}

/** No suppliers to offer. */
const NO_SUPPLIERS = Promise.resolve(undefined);

/** The section once the locations, the suppliers and the account's ways are in. */
function LoadedView({ locations, mayDelete, suppliers, ...properties }: StockItemViewProperties) {
  const labelCodes = new Map(use(locations).map((location) => [location.id, location.labelCode]));
  const offered = use(suppliers ?? NO_SUPPLIERS);
  return (
    <View {...properties} labelCodes={labelCodes} mayDelete={use(mayDelete)} {...(offered && { suppliers: offered })} />
  );
}

/**
 * The Stock page's Items: stock-web-library's section (each item's stock on hand, reserved and free, Below Minimum,
 * and where it is, each place named by the configuration and linked to its location's page), with Add Item and Edit
 * (who it is bought from too: Supplier, reference and unit cost, given `suppliers`), and Delete for an account that may (`stock:delete`), each through its operation.
 *
 * @example
 * <StockItemView locale="en" words={screen.words} items={items} locations={locations} mayDelete={ways.then((way) => way.delete)} perform={screen.perform} />
 */
export function StockItemView(properties: StockItemViewProperties) {
  const { locale, words, items, perform, currency } = properties;
  return (
    <Suspense
      fallback={
        <View
          locale={locale}
          words={words}
          items={items}
          perform={perform}
          {...(currency && { currency })}
          mayDelete={false}
        />
      }
    >
      <LoadedView {...properties} />
    </Suspense>
  );
}
