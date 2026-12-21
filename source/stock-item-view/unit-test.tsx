// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { StockItemView } from "@sharadox/platform-web-library/stock-item-view";
import { ITEMS, LOCATIONS, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

afterEach(cleanup);

const draw = (mayDelete: boolean) =>
  act(async () =>
    render(
      <StockItemView
        locale="en"
        words={WAREHOUSE_WORDS}
        items={Promise.resolve(ITEMS)}
        locations={Promise.resolve(LOCATIONS)}
        mayDelete={Promise.resolve(mayDelete)}
        perform={vi.fn()}
      />,
    ),
  );

test("the items with their stock, each place named by the configuration and linked to its location's page", async () => {
  await draw(true);
  expect(screen.getAllByText(ITEMS[0]!.name).length).toBeGreaterThan(0);
  const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links).toContain("/en/stock/location/9E5P3QXS");
  expect(document.body.textContent).toContain("Workshop");
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: /^More · / })[0]!));
  expect(screen.getByRole("menuitem", { name: "Delete" })).toBeTruthy();
});

test("an account that may not delete items gets no Delete", async () => {
  await draw(false);
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: /^More · / })[0]!));
  expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
});
