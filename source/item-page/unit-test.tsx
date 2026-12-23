// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ITEM_SECTIONS, ItemPage } from "@sharadox/platform-web-library/item-page";
import { renderJob } from "../test-fixture/job-render";
import { createJobScreen, ITEMS, JOB, SOFA } from "../test-fixture/job-fixture";
import type { JobScreenOptions } from "../test-fixture/job-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
afterEach(cleanup);
const open = (options: JobScreenOptions = {}, itemId = SOFA) =>
  renderJob(
    <ItemPage
      screen={createJobScreen(options)}
      jobId={JOB}
      itemId={itemId}
      currency="EUR"
      siteAddress="https://platform.example.com"
    />,
  );
const region = (name: string) => screen.queryByRole("region", { name });

test("declares its sections", () => {
  expect(ITEM_SECTIONS.map((section) => section.key)).toEqual(["details", "price", "tasks", "label"]);
});

test("shows the item's details, price, tasks with their dependencies, and its label", async () => {
  await open();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ITEMS[0]!.description);
  expect(within(region("Price and Discounts")!).getByText("Price Typed by Staff")).toBeTruthy();
  expect(within(region("Tasks")!).getAllByText("Waits For:").length).toBe(4);
  expect(within(region("Label")!).getByText("7K3M9QX1")).toBeTruthy();
});

test("without price:read there is no price; an item of another job says so", async () => {
  await open({ denied: ["price:read"] });
  expect(region("Price and Discounts")).toBeNull();
  cleanup();
  await open({ results: { "item-read": { ...ITEMS[0], jobId: "another" } } });
  expect(
    screen.getAllByText("This item doesn't exist on this job, or your account can't see it.").length,
  ).toBeGreaterThan(0);
});

test("a work role that may not read the client still gets the item's label, without the client's surname", async () => {
  await open({
    results: {
      "party-read": () => {
        throw new Error("party-read: scope");
      },
    },
  });
  const label = region("Label")!;
  expect(within(label).getByText("7K3M9QX1")).toBeTruthy();
  expect(within(label).getByText(ITEMS[0]!.description)).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
