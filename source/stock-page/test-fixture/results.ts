import { ITEMS, LOCATIONS, ORDERS, SUPPLIER_NAMES, WAREHOUSES } from "../../test-fixture/stock-fixture";

const draft = {
  ...ORDERS[1]!,
  id: "0193b6f2-0000-7000-8000-000000000049",
  number: "PO-2027-0009",
  state: "draft" as const,
  placedAt: null,
};

/** What the Stock page reads, as Luis Pires Decor's workshop and showroom would answer. */
export const STOCK_RESULTS = {
  "stock-item-list": (input: unknown) => ({
    items: (input as { belowMinimum?: boolean }).belowMinimum
      ? ITEMS.filter((item) => item.minimum !== null && item.level.free < item.minimum)
      : ITEMS,
    nextCursor: null,
  }),
  "storage-location-list": { items: LOCATIONS, nextCursor: null },
  "warehouse-list": { items: WAREHOUSES, nextCursor: null },
  "party-list": { items: SUPPLIER_NAMES, nextCursor: null },
  "supplier-order-list": (input: unknown) => ({
    items: (input as { states?: string[] }).states ? ORDERS : [...ORDERS, draft],
    nextCursor: null,
  }),
};
