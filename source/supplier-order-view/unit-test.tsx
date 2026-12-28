// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { SupplierOrderView } from "@sharadox/platform-web-library/supplier-order-view";
import { ITEMS, LOCATIONS, ORDERS, SUPPLIER, SUPPLIER_NAMES, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => navigation,
}));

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

test("New Supplier Order: a supplier and lines of stock items, placed at once through supplier-order-create, the page read again", async () => {
  const perform = vi.fn(async () => ({ result: null }) as never);
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <SupplierOrderView
          locale="en"
          words={WAREHOUSE_WORDS}
          orders={Promise.resolve(ORDERS)}
          belowMinimum={Promise.resolve([])}
          suppliers={Promise.resolve(SUPPLIER_NAMES)}
          stockItems={Promise.resolve(ITEMS)}
          locations={Promise.resolve(LOCATIONS)}
          currency="EUR"
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "New Supplier Order" }));
  const form = within(screen.getByRole("dialog", { name: "New Supplier Order" }));
  fireEvent.click(form.getByRole("combobox", { name: "Supplier" }));
  fireEvent.click(form.getByRole("option", { name: SUPPLIER_NAMES[0]!.name }));
  fireEvent.click(form.getByRole("button", { name: "Add Line" }));
  fireEvent.click(form.getByRole("combobox", { name: "Item · Line 1" }));
  fireEvent.click(form.getByRole("option", { name: ITEMS[0]!.name }));
  const quantity = form.getByRole("spinbutton", { name: "Quantity · Line 1" });
  fireEvent.change(quantity, { target: { value: "20" } });
  fireEvent.blur(quantity);
  await act(async () => fireEvent.click(form.getByRole("button", { name: "Place Order" })));
  expect(perform).toHaveBeenCalledWith("supplier-order-create", {
    supplierPartyId: SUPPLIER.fabric,
    lines: [{ stockItemId: ITEMS[0]!.id, quantity: 20, unitCostAmount: 2450 }],
    place: true,
  });
  expect(navigation.refresh).toHaveBeenCalled();
});
