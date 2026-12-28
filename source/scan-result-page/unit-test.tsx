// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ScanResultPage } from "@sharadox/platform-web-library/scan-result-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/en/scan",
}));

afterEach(cleanup);

const ITEM = { id: "item-1", jobId: "job-1", itemType: "sofa", description: "Three-seat sofa", labelCode: "7K3MQXZ9" };

const draw = async (results: Record<string, unknown>) => {
  const reads: [string, unknown][] = [];
  const fixture = createFixtureScreen({
    results: Object.fromEntries(
      Object.entries(results).map(([name, result]) => [name, (input: unknown) => (reads.push([name, input]), result)]),
    ),
    words: { "platform.item_type.sofa": "Sofa" },
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ScanResultPage screen={fixture} code="7k3m-qxz9" />
      </ToastProvider>,
    ),
  );
  return reads;
};

test("a scanned item: what the code names, the person's feed of its job and the item's tasks, all through the registry", async () => {
  const reads = await draw({
    "item-label-read": ITEM,
    "feed-read": { feed: { now: [], next: [], onHold: [], assignedToOthers: [] }, names: { taskTypes: {}, items: {} } },
    "task-list": { items: [], nextCursor: null },
  });
  expect(screen.getByRole("region", { name: "Three-seat sofa" }).textContent).toContain("Sofa");
  expect(reads).toEqual([
    ["item-label-read", { code: "7k3m-qxz9" }],
    ["feed-read", { filter: { jobIds: ["job-1"] }, locale: "en" }],
    ["task-list", { itemId: "item-1" }],
  ]);
});

test("what the person may not read of an item leaves its parts out", async () => {
  await draw({ "item-label-read": ITEM });
  expect(screen.getByRole("heading", { name: "Nothing for You Here" })).toBeTruthy();
});

test("a location or nothing reads no tasks", async () => {
  const reads = await draw({});
  expect(screen.getByRole("heading", { name: "No Item or Location Has This Code" })).toBeTruthy();
  expect(reads).toEqual([]);
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});
