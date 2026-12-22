import type { ScreenWays } from "@sharadox/platform-web-library/screen-way-read/type";

/**
 * Which ways of the platform's Actions show each part of the Stock area (any one is enough; the server still refuses
 * what an account may not do): Items and Warehouses for `stock:read`, Delete for `stock:delete`, Move Here for
 * `stock:write`, Supplier Orders (To Order, placing, canceling) for those who order (`supplier-order:create`), and
 * Arrivals for those who receive goods (`stock-arrival:create`, the manufacturer's only way into stock, or
 * `supplier-order:write`). Stock use, transfers and counts stay behind `stock:write`.
 *
 * @example
 * const ways = readScreenWays(screen, STOCK_ACCESS);
 */
export const STOCK_ACCESS = {
  item: [{ action: "stock", way: "read" }],
  delete: [{ action: "stock", way: "delete" }],
  move: [{ action: "stock", way: "write" }],
  order: [{ action: "supplier-order", way: "create" }],
  arrival: [
    { action: "stock-arrival", way: "create" },
    { action: "supplier-order", way: "write" },
  ],
} as const satisfies ScreenWays<string>;
