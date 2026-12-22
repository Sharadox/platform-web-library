// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { SupplierOrderView } from "@sharadox/platform-web-library/supplier-order-view";
import { ITEMS, LOCATIONS, ORDERS, SUPPLIER_NAMES, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

afterEach(cleanup);

test("what to order by supplier, then the orders with the suppliers' names", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <SupplierOrderView
          locale="en"
          words={WAREHOUSE_WORDS}
          orders={Promise.resolve(ORDERS)}
          belowMinimum={Promise.resolve(ITEMS)}
          suppliers={Promise.resolve(SUPPLIER_NAMES)}
          stockItems={Promise.resolve(ITEMS)}
          locations={Promise.resolve(LOCATIONS)}
          perform={vi.fn()}
        />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("heading", { name: "To Order" })).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Create Draft Order" }).length).toBe(2);
  expect(screen.getAllByText("PO-2027-0007").length).toBeGreaterThan(0);
  expect(screen.getAllByText(SUPPLIER_NAMES[1]!.name).length).toBeGreaterThan(0);
});

test("a supplier whose name couldn't be read shows by its id", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <SupplierOrderView
          locale="en"
          words={{}}
          orders={Promise.resolve(ORDERS)}
          belowMinimum={Promise.resolve([])}
          suppliers={Promise.resolve([])}
          stockItems={Promise.resolve(ITEMS)}
          locations={Promise.resolve(LOCATIONS)}
          perform={vi.fn()}
        />
      </ToastProvider>,
    ),
  );
  expect(document.body.textContent).toContain(ORDERS[1]!.supplierPartyId);
  expect(screen.getByText("Nothing to Order")).toBeTruthy();
});
