// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ArrivalView } from "@sharadox/platform-web-library/arrival-view";
import { ITEMS, LOCATIONS, ORDERS, SUPPLIER_NAMES, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));

afterEach(() => {
  cleanup();
  navigation.refresh.mockClear();
});

const draw = async (
  perform = vi.fn(async () => ({ result: null }) as never),
  orders = ORDERS,
  suppliers = SUPPLIER_NAMES,
) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ArrivalView
          locale="en"
          words={WAREHOUSE_WORDS}
          orders={Promise.resolve(orders)}
          suppliers={Promise.resolve(suppliers)}
          stockItems={Promise.resolve(ITEMS)}
          locations={Promise.resolve(LOCATIONS)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  // React reveals content at least 300 ms after its fallback showed.
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  return perform;
};

const choose = async (label: RegExp) => {
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Order" })));
  await act(async () => fireEvent.click(screen.getByRole("option", { name: label })));
};

test("the orders on their way to choose from, by number and supplier", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Order" })));
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
    `PO-2027-0007 · ${SUPPLIER_NAMES[0]!.name}`,
    `PO-2027-0008 · ${SUPPLIER_NAMES[1]!.name}`,
  ]);
});

test("an account that may not read suppliers sees the orders by number", async () => {
  await draw(undefined, ORDERS, []);
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Order" })));
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["PO-2027-0007", "PO-2027-0008"]);
});

test("an order chosen opens the arrival form for its lines; Cancel closes it", async () => {
  await draw();
  await choose(/PO-2027-0008/);
  expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Cancel" })));
  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
});

test("recording an arrival records it through the operation, counts it at once and closes the form", async () => {
  const perform = await draw();
  await choose(/PO-2027-0008/);
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Put In" })));
  await act(async () => fireEvent.click(screen.getByRole("option", { name: "Showroom and Office · S-01" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Record" })));
  expect(perform).toHaveBeenCalledWith("supplier-order-arrival-record", {
    supplierOrderLineId: ORDERS[1]!.lines[0]!.id,
    quantity: 12,
    storageLocationId: LOCATIONS[3]!.id,
  });
  expect(screen.getByText("Arrival recorded.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Record" })).toBeNull();
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Order" })));
  expect(screen.getAllByRole("option")).toHaveLength(1);
  // The stock items' quantities and the orders are read again.
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
});

test("a refused arrival keeps the order waiting, saying why", async () => {
  await draw(vi.fn(async () => ({ reason: "arrival-too-much" }) as never));
  await choose(/PO-2027-0008/);
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Put In" })));
  await act(async () => fireEvent.click(screen.getByRole("option", { name: "Workshop · A-01" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Record" })));
  // The form stays open as chosen, the refusal on the quantity.
  const quantity = screen.getByRole("spinbutton", { name: "Quantity" });
  expect(quantity.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByRole("combobox", { name: "Put In" }).textContent).toContain("Workshop · A-01");
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Order" })));
  expect(screen.getAllByRole("option")).toHaveLength(2);
  expect(navigation.refresh).not.toHaveBeenCalled();
});

test("while the server answers, the form stays open with its loader, even for the order's last arrival", async () => {
  let answer: (value: unknown) => void = () => {};
  const perform = vi.fn(() => new Promise((resolve) => (answer = resolve)) as never);
  await draw(perform);
  await choose(/PO-2027-0008/);
  await act(async () => fireEvent.click(screen.getByRole("combobox", { name: "Put In" })));
  await act(async () => fireEvent.click(screen.getByRole("option", { name: "Workshop · A-01" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Record" })));
  expect(screen.getByRole("button", { name: /Saving/ })).toBeTruthy();
  await act(async () => answer({ reason: "failed" }));
  expect(screen.getByRole("button", { name: "Record" })).toBeTruthy();
  expect(screen.getByRole("spinbutton", { name: "Quantity" }).getAttribute("aria-invalid")).toBeNull();
});

test("with nothing on its way it says so", async () => {
  await draw(undefined, []);
  expect(screen.getByText("Nothing on Its Way")).toBeTruthy();
});
