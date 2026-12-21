// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import { LocationView } from "@sharadox/platform-web-library/location-view";
import { ITEMS, LOCATION_STOCK, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

afterEach(cleanup);

const draw = async (location: StorageLocationStock | null, mayMove: boolean) => {
  await act(async () =>
    render(
      <LocationView
        locale="en"
        words={WAREHOUSE_WORDS}
        location={Promise.resolve(location)}
        stockItems={Promise.resolve(ITEMS)}
        mayMove={Promise.resolve(mayMove)}
        perform={vi.fn()}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
};

test("a shelf's page: its warehouse and code, what is there, and Move Here for an account that may", async () => {
  await draw(LOCATION_STOCK, true);
  expect(document.body.textContent).toContain("Workshop");
  expect(document.body.textContent).toContain("F-03");
  expect(screen.getAllByText(ITEMS[0]!.name).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Move Here" })).toBeTruthy();
});

test("an account that may not move stock sees what is there without Move Here", async () => {
  await draw(LOCATION_STOCK, false);
  expect(screen.queryByRole("button", { name: "Move Here" })).toBeNull();
});

test("a label no shelf has says so", async () => {
  await draw(null, true);
  expect(screen.getByText("No Such Location")).toBeTruthy();
});
