// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LocationPage } from "@sharadox/platform-web-library/location-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { ITEMS, LOCATION_STOCK, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => navigation,
}));

afterEach(cleanup);

const draw = async (results: Record<string, unknown>, denied: string[] = []) => {
  await act(async () =>
    render(
      <LocationPage screen={createFixtureScreen({ results, words: WAREHOUSE_WORDS, denied })} labelCode="9E5P3QXS" />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
};

test("the shelf its label names, with what is there and Move Here", async () => {
  await draw({
    "storage-location-read": (input: unknown) => {
      expect(input).toEqual({ labelCode: "9E5P3QXS" });
      return LOCATION_STOCK;
    },
    "stock-item-list": { items: ITEMS, nextCursor: null },
  });
  expect(screen.getByRole("region", { name: "Location" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Move Here" })).toBeTruthy();
});

test("without stock:write there is no Move Here, and the catalogue isn't read", async () => {
  await draw({ "storage-location-read": LOCATION_STOCK }, ["stock:write"]);
  expect(screen.getAllByText(ITEMS[0]!.name).length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Move Here" })).toBeNull();
});

test("a label no shelf has says so; any other refusal says the part couldn't be read", async () => {
  const refusal = (reason: string) => () => Promise.reject(Object.assign(new Error(reason), { reason }));
  await draw({ "storage-location-read": refusal("storage-location-missing"), "stock-item-list": { items: [] } });
  expect(screen.getByText("No Such Location")).toBeTruthy();
  cleanup();
  await draw({ "storage-location-read": refusal("action"), "stock-item-list": { items: [] } });
  expect(screen.getByRole("note").textContent).toContain("couldn't be loaded");
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, navigation.refresh);
});
