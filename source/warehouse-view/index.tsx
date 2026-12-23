"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useMemo } from "react";
import { WarehouseSection } from "@sharadox/stock-web-library/warehouse-section";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { stockHandlers } from "@sharadox/platform-web-library/stock-handler";
import { storageLocationPath } from "@sharadox/platform-web-library/storage-location-path";
import { warehouseLabelPath } from "@sharadox/platform-web-library/warehouse-label-path";
import type { WarehouseViewProperties } from "@sharadox/platform-web-library/warehouse-view/type";

/** The section, with Delete for an account that may. */
function View({
  locale,
  words,
  warehouses,
  perform,
  mayDelete,
}: Omit<WarehouseViewProperties, "mayDelete"> & { mayDelete: boolean }) {
  const router = useRouter();
  const handlers = useMemo(() => stockHandlers(perform, () => router.refresh()), [perform, router]);
  return (
    <WarehouseSection
      hideTitle
      locale={locale}
      warehouses={warehouses}
      warehouseName={configurationWord(words, "warehouse")}
      labelHref={(warehouse) => warehouseLabelPath(locale, warehouse.id)}
      locationHref={(location) => storageLocationPath(locale, location.labelCode)}
      onCreateWarehouse={handlers.createWarehouse}
      onCreateLocation={handlers.createLocation}
      {...(mayDelete && { onDeleteWarehouse: handlers.deleteWarehouse, onDeleteLocation: handlers.deleteLocation })}
    />
  );
}

/** The section once the account's ways are in. */
function LoadedView({ mayDelete, ...properties }: WarehouseViewProperties) {
  return <View {...properties} mayDelete={use(mayDelete)} />;
}

/**
 * The Stock page's Warehouses and Locations: stock-web-library's section (each warehouse, named by the configuration,
 * with its shelves linked to their pages, Add Location, and Print Labels opening its label sheet), with Add Warehouse,
 * and Delete for an account that may (`stock:delete`), each through its operation.
 *
 * @example
 * <WarehouseView locale="en" words={screen.words} warehouses={warehouses} mayDelete={ways.then((way) => way.delete)} perform={screen.perform} />
 */
export function WarehouseView(properties: WarehouseViewProperties) {
  return (
    <Suspense fallback={<View {...properties} mayDelete={false} />}>
      <LoadedView {...properties} />
    </Suspense>
  );
}
