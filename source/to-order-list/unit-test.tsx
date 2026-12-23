// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ToOrderList } from "@sharadox/platform-web-library/to-order-list";
import { toOrderLines } from "@sharadox/platform-web-library/to-order-line";
import type { ToOrderLine } from "@sharadox/platform-web-library/to-order-line/type";
import { ITEMS, SUPPLIER, SUPPLIER_NAMES } from "../test-fixture/stock-fixture";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => navigation,
}));

afterEach(() => {
  cleanup();
  navigation.refresh.mockClear();
});

const names = Object.fromEntries(SUPPLIER_NAMES.map(({ id, name }) => [id, name]));
const draw = (lines: readonly ToOrderLine[], perform = vi.fn(async () => ({ result: null }) as never)) => {
  render(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <ToOrderList locale="en" lines={lines} supplierName={(id) => names[id] ?? id} perform={perform} />
    </ToastProvider>,
  );
  return perform;
};

test("what to order, one card per supplier with its lines and total, then those without a supplier", () => {
  draw([
    ...toOrderLines(ITEMS),
    {
      ...toOrderLines(ITEMS)[0]!,
      stockItemId: "job-material",
      quantity: 4,
      reason: { kind: "job", jobNumber: "2027-0012" },
    },
  ]);
  const fabric = screen.getByRole("region", { name: names[SUPPLIER.fabric] });
  expect(within(fabric).getAllByRole("listitem")).toHaveLength(2);
  expect(fabric.textContent).toContain("Below Minimum");
  expect(fabric.textContent).toContain("Job 2027-0012");
  expect(fabric.textContent).toContain("€379.75");
  const none = screen.getByRole("region", { name: "No Supplier Yet" });
  expect(within(none).queryByRole("button")).toBeNull();
  expect(screen.getAllByRole("button", { name: "Create Draft Order" })).toHaveLength(2);
});

test("Create Draft Order orders the supplier's lines, and the group goes once done", async () => {
  const perform = draw(toOrderLines(ITEMS));
  const foam = screen.getByRole("region", { name: names[SUPPLIER.foam] });
  await act(async () => fireEvent.click(within(foam).getByRole("button", { name: "Create Draft Order" })));
  expect(perform).toHaveBeenCalledWith("supplier-order-create", {
    supplierPartyId: SUPPLIER.foam,
    lines: [{ stockItemId: ITEMS[1]!.id, quantity: 5, unitCostAmount: 1890 }],
  });
  expect(screen.queryByRole("region", { name: names[SUPPLIER.foam] })).toBeNull();
  expect(screen.getByText("Draft order created.")).toBeTruthy();
  // The new draft shows in Supplier Orders: the page reads its data again.
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
});

test("a refused order keeps its group, saying why", async () => {
  draw(
    toOrderLines(ITEMS),
    vi.fn(async () => ({ reason: "action" }) as never),
  );
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Create Draft Order" })[0]!));
  expect(screen.getByRole("region", { name: names[SUPPLIER.fabric] })).toBeTruthy();
  expect(screen.getByText("Your account can't do this.")).toBeTruthy();
  expect(navigation.refresh).not.toHaveBeenCalled();
});

test("with nothing to order it says so", () => {
  draw([]);
  expect(screen.getByText("Nothing to Order")).toBeTruthy();
});
