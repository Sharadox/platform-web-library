import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { ArrivalValues } from "@sharadox/stock-web-library/arrival-form/type";
import type { StockItemValues } from "@sharadox/stock-web-library/stock-item-form/type";
import type { TransferValues } from "@sharadox/stock-web-library/storage-location-card/type";
import type {
  SupplierOrderCreateValues,
  SupplierOrderUpdateValues,
} from "@sharadox/stock-web-library/supplier-order-section/type";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

/**
 * The stock library's screens' callbacks bound to the platform's operations (through the site's server action, so the
 * registry applies Roles and scopes), each answering as the screens take it (`ScreenAnswer`); `onDone` runs after
 * each change done (the page's data read again in place: `router.refresh()`), never after a refusal.
 *
 * @example
 * const handlers = stockHandlers(perform, router.refresh);
 * <StockItemSection … onCreate={handlers.createItem} onUpdate={handlers.updateItem} />
 */
export function stockHandlers(perform: PlatformPerform, onDone?: () => void) {
  const run = async (name: string, input: object): Promise<ScreenAnswer> => {
    const answer = await toScreenAnswer(perform(name, input));
    if (answer === null) onDone?.();
    return answer;
  };
  return {
    createItem: (values: StockItemValues) => run("stock-item-create", values),
    updateItem: (values: StockItemValues & { stockItemId: string }) => run("stock-item-update", values),
    deleteItem: (stockItemId: string) => run("stock-item-delete", { stockItemId }),
    createWarehouse: (warehouse: { identifier: string }) => run("warehouse-create", warehouse),
    deleteWarehouse: (warehouseId: string) => run("warehouse-delete", { warehouseId }),
    createLocation: (location: { warehouseId: string; code: string }) => run("storage-location-create", location),
    deleteLocation: (storageLocationId: string) => run("storage-location-delete", { storageLocationId }),
    createOrder: (order: SupplierOrderCreateValues) => run("supplier-order-create", order),
    updateOrder: (order: SupplierOrderUpdateValues) => run("supplier-order-update", order),
    placeOrder: (supplierOrderId: string) => run("supplier-order-place", { supplierOrderId }),
    cancelOrder: (supplierOrderId: string) => run("supplier-order-cancel", { supplierOrderId }),
    recordArrival: (arrival: ArrivalValues) => run("supplier-order-arrival-record", arrival),
    transfer: ({ stockItemId, fromStorageLocationId, toStorageLocationId, quantity }: TransferValues) =>
      run("stock-movement-create", {
        kind: "transfer",
        stockItemId,
        fromLocationId: fromStorageLocationId,
        toLocationId: toStorageLocationId,
        quantity,
      }),
  };
}
