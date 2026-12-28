// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { WarehouseLabelPage } from "@sharadox/platform-web-library/warehouse-label-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";
import { LABEL_RESULTS } from "./test-fixture/results";

afterEach(cleanup);

test("a warehouse's shelves' labels on A4 sheets, titled with its name, each with its code to type", async () => {
  await act(async () =>
    render(
      <WarehouseLabelPage
        screen={createFixtureScreen({ results: LABEL_RESULTS, words: WAREHOUSE_WORDS })}
        warehouseId="0193b6f2-0000-7000-8000-000000000001"
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  expect(screen.getByText("Labels · Workshop")).toBeTruthy();
  expect(screen.getAllByText("A-01").length).toBeGreaterThan(0);
  expect(document.body.textContent).toContain("7K3M9QXZ");
  expect(screen.getByRole("button", { name: /Print/ })).toBeTruthy();
});

test("a warehouse without shelves still names itself", async () => {
  await act(async () =>
    render(
      <WarehouseLabelPage
        screen={createFixtureScreen({
          results: { "warehouse-label-read": { items: [] }, "warehouse-read": { identifier: "showroom" } },
          words: WAREHOUSE_WORDS,
        })}
        warehouseId="0193b6f2-0000-7000-8000-000000000002"
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  expect(screen.getByText("Labels · Showroom and Office")).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
