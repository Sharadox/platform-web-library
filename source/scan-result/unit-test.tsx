// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { FeedEntry } from "@sharadox/work-web-library/feed-order/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { ScanResultProperties } from "@sharadox/platform-web-library/scan-result/type";
import type { ScanTarget } from "@sharadox/platform-web-library/scan-target-read/type";

const navigation = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));

const { ScanResult } = await import("@sharadox/platform-web-library/scan-result");

beforeEach(() => {
  navigation.refresh.mockReset();
  navigation.replace.mockReset();
});
afterEach(cleanup);

const ITEM = {
  id: "item-1",
  jobId: "job-1",
  itemType: "sofa",
  position: 1,
  description: "Three-seat sofa, reupholstered in linen",
  quantity: 1,
  unit: "unit",
  unitPrice: null,
  taxRate: null,
  priceManual: false,
  canceled: false,
  pendingChange: false,
  labelCode: "7K3MQXZ9",
  discounts: [],
} satisfies Item;
const entry = (id: string, state: string, more: Partial<FeedEntry["task"]> = {}, blockers: object[] = []) =>
  ({
    task: {
      id,
      itemId: "item-1",
      jobId: "job-1",
      jobNumber: "LPD-2027-0012",
      taskTypeId: `type-${id}`,
      state,
      ...more,
    },
    priority: 0,
    deadline: null,
    urgent: false,
    blockers,
  }) as unknown as FeedEntry;
const FEED: PlatformFeed = {
  feed: {
    now: [
      entry("sew", "ready"),
      entry("cut", "started"),
      entry("other", "ready", { itemId: "item-2" }),
      entry("mystery", "scheduled"),
    ],
    next: [
      entry("upholster", "blocked", {}, [
        { kind: "dependency", subjectId: "sew", expectedOn: null },
        { kind: "dependency", subjectId: "gone", expectedOn: null },
        { kind: "dependency", subjectId: "unknown", expectedOn: null },
        { kind: "material", subjectId: "line-1", expectedOn: "2027-01-08" },
      ]),
    ],
    onHold: [],
    assignedToOthers: [entry("covered", "ready")],
  },
  names: {
    taskTypes: { "type-sew": "Sewing", "type-cut": "Cutting", "type-upholster": "Upholstery" },
    items: { "item-1": ITEM.description },
  },
};
const TASKS = [
  { id: "cut", taskTypeId: "type-cut", state: "started", requiredTaskIds: [] },
  { id: "sew", taskTypeId: "type-sew", state: "ready", requiredTaskIds: ["cut"] },
  { id: "upholster", taskTypeId: "type-upholster", state: "blocked", requiredTaskIds: ["sew"] },
  { id: "unknown", taskTypeId: "type-unknown", state: "ready", requiredTaskIds: [] },
] as unknown as TaskSummary[];
const WORDS = { "platform.item_type.sofa": "Sofa", "platform.warehouse.workshop": "Workshop" };

const draw = async (target: ScanTarget, properties: Partial<ScanResultProperties> = {}) => {
  const perform = vi.fn(async () => ({ result: null }));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ScanResult
          locale="en"
          perform={perform}
          words={WORDS}
          target={Promise.resolve(target)}
          feed={Promise.resolve(FEED)}
          tasks={Promise.resolve(TASKS)}
          mayWork={Promise.resolve(true)}
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return perform;
};

test("a scanned item: its card, the person's open tasks of it with Start and Finish, and its tasks in order", async () => {
  await draw({ kind: "item", item: ITEM });
  const card = screen.getByRole("region", { name: ITEM.description });
  expect(card.textContent).toContain("Sofa");
  expect(card.textContent).toContain("7K3MQXZ9");
  expect(within(card).getByRole("link", { name: "LPD-2027-0012" }).getAttribute("href")).toBe("/en/job/job-1");
  expect(
    within(card)
      .getByRole("link", { name: /Open the Item/ })
      .getAttribute("href"),
  ).toBe("/en/job/job-1/item/item-1");
  const tasks = screen.getByRole("region", { name: "Your Tasks Here" });
  expect(
    within(tasks)
      .getAllByRole("article")
      .map((article) => article.getAttribute("aria-labelledby")),
  ).toEqual(["task-sew", "task-cut", "task-mystery", "task-upholster"]);
  expect(screen.getByRole("article", { name: "type-mystery" })).toBeTruthy();
  const upholstery = screen.getByRole("article", { name: "Upholstery" });
  expect(upholstery.textContent).toContain("Waiting for Sewing");
  expect(upholstery.textContent).toContain("Waiting for Another Task");
  expect(upholstery.textContent).toContain("Waiting for Material From the Supplier");
  expect(within(upholstery).queryByRole("button")).toBeNull();
  const strip = screen.getByRole("list", { name: "Every Task of the Item" });
  expect(strip.textContent).toContain("After Cutting");
  expect(strip.textContent).not.toContain("type-unknown");
});

test("Start and Finish show at once, through the registry, and read the page again once done", async () => {
  const perform = await draw({ kind: "item", item: ITEM });
  const sewing = screen.getByRole("article", { name: "Sewing" });
  await act(async () => fireEvent.click(within(sewing).getByRole("button", { name: "Start" })));
  expect(perform).toHaveBeenCalledWith("task-start", { taskId: "sew" });
  expect(sewing.textContent).toContain("Started");
  expect(within(sewing).queryByRole("button", { name: "Start" })).toBeNull();
  await act(async () => fireEvent.click(within(sewing).getByRole("button", { name: "Finish" })));
  expect(perform).toHaveBeenCalledWith("task-finish", { taskId: "sew" });
  expect(screen.queryByRole("article", { name: "Sewing" })).toBeNull();
  expect(navigation.refresh).toHaveBeenCalledTimes(2);
});

test("a refused change goes back and says why", async () => {
  await draw({ kind: "item", item: ITEM }, { perform: vi.fn(async () => ({ reason: "task-blocked" })) });
  const cutting = screen.getByRole("article", { name: "Cutting" });
  await act(async () => fireEvent.click(within(cutting).getByRole("button", { name: "Finish" })));
  expect(screen.getByRole("article", { name: "Cutting" })).toBeTruthy();
  expect(screen.getByText("This task is waiting for something else.")).toBeTruthy();
  expect(navigation.refresh).not.toHaveBeenCalled();
});

test("without the way to work on tasks, no buttons; with no open task of the person's, it says so", async () => {
  await draw({ kind: "item", item: ITEM }, { mayWork: Promise.resolve(false) });
  expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
  cleanup();
  await draw(
    { kind: "item", item: { ...ITEM, id: "item-3", labelCode: null, itemType: "chair" } },
    { feed: Promise.resolve(null), tasks: Promise.resolve([]) },
  );
  expect(screen.getByRole("heading", { name: "Nothing for You Here" })).toBeTruthy();
  expect(screen.getByRole("region", { name: ITEM.description }).textContent).toContain("chair");
  expect(screen.queryByRole("list", { name: "Every Task of the Item" })).toBeNull();
  expect(screen.queryByRole("link", { name: "LPD-2027-0012" })).toBeNull();
});

test("a scanned storage location: what is there, and its page opens", async () => {
  await draw({
    kind: "location",
    location: {
      id: "location-1",
      warehouseId: "warehouse-1",
      warehouseIdentifier: "workshop",
      code: "F-03",
      position: 3,
      labelCode: "7K3MQXZ9",
      items: [{ stockItemId: "s", name: "Linen Fabric, Natural", sku: "LIN-NAT", unit: "meter", quantity: 12.5 }],
    },
  });
  const card = screen.getByRole("region", { name: "F-03" });
  expect(card.textContent).toContain("Workshop");
  expect(card.textContent).toContain("Linen Fabric, Natural");
  expect(card.textContent).toContain("12.5 m");
  expect(
    within(card)
      .getByRole("link", { name: /Open the Location/ })
      .getAttribute("href"),
  ).toBe("/en/stock/location/7K3MQXZ9");
  expect(navigation.replace).toHaveBeenCalledWith("/en/stock/location/7K3MQXZ9");
});

test("an empty location, in an unnamed warehouse, in Portuguese", async () => {
  await draw(
    {
      kind: "location",
      location: {
        id: "l",
        warehouseId: "w",
        warehouseIdentifier: "showroom",
        code: "A-01",
        position: 1,
        labelCode: "AAAAAAAA",
        items: [],
      },
    },
    { locale: "pt" },
  );
  const card = screen.getByRole("region", { name: "A-01" });
  expect(card.textContent).toContain("showroom");
  expect(card.textContent).toContain("Ainda nada está guardado aqui.");
});

test("a code naming nothing says so, with the way back to the scanner", async () => {
  await draw({ kind: "none", code: "ZZZZ" });
  expect(screen.getByRole("heading", { name: "No Item or Location Has This Code" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Scan Again/ }).getAttribute("href")).toBe("/en/scan");
});
