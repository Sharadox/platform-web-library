import { expect, test, vi } from "vitest";
import { stockHandlers } from "@sharadox/platform-web-library/stock-handler";

test("every stock screen's callback goes to its operation, its answer as the screens take it", async () => {
  const perform = vi.fn(async (name: string) =>
    name === "supplier-order-cancel" ? { reason: "supplier-order-arrived" } : { result: null },
  );
  const handlers = stockHandlers(perform);
  const item = { name: "Velvet", sku: "TEC-VEL", unit: "meter" as const, minimum: 20 };
  expect(await handlers.createItem(item)).toBeNull();
  await handlers.updateItem({ ...item, stockItemId: "item" });
  await handlers.deleteItem("item");
  await handlers.createWarehouse({ identifier: "workshop" });
  await handlers.deleteWarehouse("warehouse");
  await handlers.createLocation({ warehouseId: "warehouse", code: "A-01" });
  await handlers.deleteLocation("location");
  await handlers.placeOrder("order");
  expect(await handlers.cancelOrder("order")).toEqual({ reason: "supplier-order-arrived" });
  await handlers.recordArrival({ supplierOrderLineId: "line", quantity: 2, storageLocationId: "location" });
  await handlers.transfer({ stockItemId: "item", fromStorageLocationId: "a", toStorageLocationId: "b", quantity: 1.5 });
  expect(perform.mock.calls).toEqual([
    ["stock-item-create", item],
    ["stock-item-update", { ...item, stockItemId: "item" }],
    ["stock-item-delete", { stockItemId: "item" }],
    ["warehouse-create", { identifier: "workshop" }],
    ["warehouse-delete", { warehouseId: "warehouse" }],
    ["storage-location-create", { warehouseId: "warehouse", code: "A-01" }],
    ["storage-location-delete", { storageLocationId: "location" }],
    ["supplier-order-place", { supplierOrderId: "order" }],
    ["supplier-order-cancel", { supplierOrderId: "order" }],
    ["supplier-order-arrival-record", { supplierOrderLineId: "line", quantity: 2, storageLocationId: "location" }],
    [
      "stock-movement-create",
      { kind: "transfer", stockItemId: "item", fromLocationId: "a", toLocationId: "b", quantity: 1.5 },
    ],
  ]);
});
