// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { StockPage } from "@sharadox/platform-web-library/stock-page";
import { createFixtureScreen, type FixtureResults } from "../test-fixture/screen-fixture";
import { STOCK_RESULTS } from "./test-fixture/results";
import { WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

// Arrivals read the page again once one is recorded.
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }), usePathname: () => "/en/stock" }));

afterEach(cleanup);

const draw = async (denied: readonly string[] = [], results: FixtureResults = STOCK_RESULTS, currency?: string) => {
  const reads: string[] = [];
  const fixture = createFixtureScreen({ results, words: WAREHOUSE_WORDS, denied });
  const page = {
    ...fixture,
    read: <Result,>(name: string, input?: unknown) => {
      reads.push(`${name} ${JSON.stringify(input ?? {})}`);
      return fixture.read<Result>(name, input);
    },
  };
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <StockPage screen={page} {...(currency && { currency })} />
      </ToastProvider>,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  return reads;
};

const sections = () =>
  screen
    .getAllByRole("region")
    .map((region) => region.id)
    .filter(Boolean);

test("a manager sees Items, Supplier Orders, Arrivals, and Warehouses and Locations", async () => {
  const reads = await draw();
  expect(sections()).toEqual(["item", "supplier-order", "arrival", "warehouse"]);
  expect(screen.getByRole("heading", { name: "To Order" })).toBeTruthy();
  expect(reads).toContain('stock-item-list {"belowMinimum":true,"limit":100}');
  expect(reads).toContain('supplier-order-list {"states":["placed","partly-arrived"],"limit":100}');
  expect(reads).toContain('party-list {"role":"supplier","limit":100}');
});

test("unit costs in the company's currency: Edit's Unit Cost and New Supplier Order's lines", async () => {
  await draw([], STOCK_RESULTS, "GBP");
  fireEvent.click(screen.getByRole("button", { name: "New Supplier Order" }));
  const dialog = within(screen.getByRole("dialog", { name: "New Supplier Order" }));
  fireEvent.click(dialog.getByRole("button", { name: "Add Line" }));
  expect(
    dialog.getByRole("spinbutton", { name: "Unit Cost · Line 1" }).closest("div")!.parentElement!.textContent,
  ).toContain("£");
});

test("the manufacturer (stock-arrival alone) sees only Arrivals, and reads nothing it may not", async () => {
  const reads = await draw(
    [
      "stock:read",
      "stock:write",
      "stock:delete",
      "supplier-order:create",
      "supplier-order:read",
      "supplier-order:write",
    ],
    {
      ...STOCK_RESULTS,
      "stock-item-list": () => Promise.reject(new Error("refused")),
      "party-list": () => Promise.reject(new Error("refused")),
      "storage-location-list": () => Promise.reject(new Error("refused")),
    },
  );
  expect(sections()).toEqual(["arrival"]);
  expect(reads.some((read) => read.startsWith("warehouse-list"))).toBe(false);
  expect(reads.some((read) => read.startsWith("supplier-order-list {}"))).toBe(false);
  expect(screen.getByRole("combobox", { name: "Order" })).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Add Item's form", async () => {
  await expectTypingKept(<PageFixture />, "Add Item");
});

test("each section says its name once, its Add in that heading's row: Add Item, New Supplier Order, Add Warehouse", async () => {
  await draw();
  for (const [section, add] of [
    ["Items", "Add Item"],
    ["Supplier Orders", "New Supplier Order"],
    ["Warehouses and Locations", "Add Warehouse"],
  ] as const) {
    expect(screen.getAllByRole("heading", { name: section })).toHaveLength(1);
    const head = screen.getByRole("heading", { name: section }).closest("header")!;
    expect(head.contains(screen.getByRole("button", { name: add }))).toBe(true);
  }
});
