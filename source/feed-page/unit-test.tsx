// @vitest-environment happy-dom
import { answerOf, pageOf } from "../test-fixture/operation-answer";
import PageFixture, { FEED_PAGE_SCREEN } from "./test-fixture";
import { FIXTURE_TASK_MATERIALS } from "../test-fixture/feed-data";
import { settlePage, settleTree } from "../test-fixture/page-settle";
import { createRealScreens } from "../test-fixture/real-screen";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { EMPTY_FEED_FILTER } from "@sharadox/platform-web-library/feed-filter-read";
import { FEED_SECTIONS, FeedPage } from "@sharadox/platform-web-library/feed-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, replace: vi.fn() }),
  usePathname: () => "/en/feed",
}));

afterEach(cleanup);

const SEWING = "0190aa00-0000-7000-8000-00000000000b";
const TASK = {
  id: "task-1",
  jobId: "job-1",
  jobNumber: "LPD-2027-0012",
  clientId: "client-1",
  itemId: "item-1",
  itemPosition: 1,
  position: 1,
  taskTypeId: SEWING,
  roleIds: [],
  assigneeIds: [],
  state: "ready",
  jobPriority: 0,
  taskPriority: 0,
  deadline: null,
  acceptedAt: null,
  sentAt: null,
  jobCreatedAt: new Date(0),
  availableOn: null,
  blockers: [],
  beforeAcceptance: false,
  jobAccepted: true,
};

const WORK_SEWING = "0190aa00-0000-7000-8000-0000000000e2";
const GRACA = "0190aa00-0000-7000-8000-0000000000f2";
const ANSWER = {
  feed: {
    now: [{ task: TASK, priority: 0, deadline: null, urgent: false, blockers: [] }],
    next: [],
    onHold: [],
    assignedToOthers: [],
  },
  names: {
    taskTypes: { [SEWING]: "Sewing" },
    workTypes: { [WORK_SEWING]: "Sewing" },
    items: { "item-1": "Living room curtains" },
  },
  workTypeIds: [WORK_SEWING],
};

test("the feed page: feed-read with every filter it takes (never a Role), the work types, people and clients", async () => {
  const reads: [string, unknown][] = [];
  const record = (name: string, result: unknown) => (input: unknown) => (reads.push([name, input]), result);
  const fixture = createFixtureScreen({
    results: {
      "feed-read": record("feed-read", ANSWER),
      "party-read": record("party-read", { name: "Maria Fernandes" }),
      "work-type-list": record(
        "work-type-list",
        pageOf("work-type-list", [
          { id: WORK_SEWING, identifier: "sewing", taskTypes: ["sewing"], staffMemberIds: [] },
        ]),
      ),
      "staff-list": record("staff-list", {
        items: [
          { id: "staff-1", name: "Graça Magalhães", accountId: GRACA, createdAt: new Date(0) },
          { id: "staff-2", name: "Someone Without an Account", accountId: null, createdAt: new Date(0) },
        ],
      }),
    },
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage
          screen={fixture}
          filter={{ ...EMPTY_FEED_FILTER, everyWorkType: true, assigneeIds: [GRACA], urgent: true }}
          staffMemberId="staff-1"
        />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("heading", { name: "Sewing" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Maria Fernandes" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Graça Magalhães" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByRole("button", { name: "Someone Without an Account" })).toBeNull();
  expect(screen.getByRole("link", { name: "LPD-2027-0012" }).getAttribute("href")).toBe("/en/job/job-1");
  expect(reads).toEqual([
    ["feed-read", { locale: "en", everyWorkType: true, assigneeIds: [GRACA], urgent: true }],
    ["work-type-list", {}],
    ["staff-list", {}],
    ["party-read", { partyId: "client-1" }],
  ]);
  expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
});

test("without the work type list or the staff: the feed's own work types, and no people", async () => {
  const fixture = createFixtureScreen({
    results: { "feed-read": ANSWER, "party-read": { name: "Maria Fernandes" } },
    denied: ["priority:write"],
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage screen={fixture} filter={EMPTY_FEED_FILTER} />
      </ToastProvider>,
    ),
  );
  const workTypes = screen.getByRole("group", { name: "Work Types" });
  expect([...workTypes.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
    "Every Work Type",
    "Sewing",
  ]);
  expect(screen.getByText("Showing your work types: Sewing.")).toBeTruthy();
});

test("every work type the company has (work-type-list's page) is a chip, even one the feed doesn't name", async () => {
  const carpentry = "0190aa00-0000-7000-8000-0000000000e3";
  const fixture = createFixtureScreen({
    results: {
      "feed-read": {
        ...ANSWER,
        names: { ...ANSWER.names, workTypes: { [WORK_SEWING]: "Sewing", [carpentry]: "Carpentry" } },
      },
      "party-read": { name: "Maria Fernandes" },
      "work-type-list": pageOf("work-type-list", [
        { id: WORK_SEWING, identifier: "sewing", taskTypes: ["sewing"], staffMemberIds: [] },
        { id: carpentry, identifier: "carpentry", taskTypes: [], staffMemberIds: [] },
      ]),
    },
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage screen={fixture} filter={EMPTY_FEED_FILTER} />
      </ToastProvider>,
    ),
  );
  const workTypes = screen.getByRole("group", { name: "Work Types" });
  expect([...workTypes.querySelectorAll("button")].map((button) => button.textContent)).toContain("Carpentry");
});

test("a feed that can't be read says so in its place", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage screen={createFixtureScreen({ locale: "pt" })} filter={EMPTY_FEED_FILTER} />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("note").textContent).toBe("Não foi possível carregar esta parte. Atualize a página.");
});

test("its sections, for the area's side menu", () => {
  expect(FEED_SECTIONS.map(({ key, label }) => [key, label.en])).toEqual([
    ["now", "Now"],
    ["next", "Next"],
    ["on-hold", "On Hold"],
    ["assigned-to-others", "Assigned to Others"],
  ]);
});

test("each task's materials from task-material-list, one read per job of the feed, shown under the task", async () => {
  const reads: unknown[] = [];
  const fixture = createFixtureScreen({
    words: { "platform.warehouse.workshop": "Workshop" },
    results: {
      "feed-read": ANSWER,
      "party-read": { name: "Maria Fernandes" },
      "task-material-list": (input: unknown) => {
        reads.push(input);
        return pageOf("task-material-list", [
          {
            id: "material-1",
            taskId: "task-1",
            itemId: "item-1",
            jobId: "job-1",
            stockItemId: "stock-1",
            name: "Linen Fabric, Natural",
            sku: "LIN-01",
            unit: "meter",
            quantity: 6,
            supplierOrderLineId: null,
            state: "in-stock",
            expectedOn: null,
            places: [
              {
                storageLocationId: "location-1",
                warehouseId: "warehouse-1",
                warehouseIdentifier: "workshop",
                code: "F-03",
                quantity: 20,
              },
            ],
          },
        ]);
      },
    },
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage screen={fixture} filter={EMPTY_FEED_FILTER} />
      </ToastProvider>,
    ),
  );
  expect(reads).toEqual([{ jobId: "job-1" }]);
  const material = await screen.findByRole("group", { name: "Linen Fabric, Natural" });
  expect(material.textContent).toContain("6 m");
  expect(material.textContent).toContain("Workshop · F-03");
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// On the platform's real registry, for an account with every way but no Party of its own and no staff member (the
// company's owner signed in): its response ends, every promise settled.
test("on the real registry, for an owner without a Party or a staff member, its response ends", async () => {
  const real = await createRealScreens();
  try {
    const tree = FeedPage({ screen: await real.screenFor("office"), filter: EMPTY_FEED_FILTER });
    expect(await settleTree(tree)).toEqual({ promises: "settled", stream: "ended" });
  } finally {
    await real.close();
  }
});

// The fixture is served to the browser too, so it can't check itself against the registry: this test does.
test("the fixture's work types and materials are what their operations answer", async () => {
  const workTypes = await FEED_PAGE_SCREEN.read("work-type-list", {});
  expect(answerOf("work-type-list", workTypes)).toBe(workTypes);
  for (const jobId of new Set(FIXTURE_TASK_MATERIALS.map((material) => material.jobId))) {
    // The feed's fixture names its things by words, not UUIDs: the page's shape is what is checked.
    const materials = await FEED_PAGE_SCREEN.read<{ items: unknown[] }>("task-material-list", { jobId });
    expect(materials).toEqual(pageOf("task-material-list", materials.items));
  }
});

test("Add Note in the feed's More menu for whoever may write tasks (task:write or assigned-task:write), never for others", async () => {
  const page = (denied: string[]) =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage
          screen={createFixtureScreen({ results: { "feed-read": ANSWER }, denied })}
          filter={EMPTY_FEED_FILTER}
        />
      </ToastProvider>,
    );
  const more = async () => {
    await act(async () => screen.getByRole("button", { name: "More" }).click());
    return screen.queryByRole("menuitem", { name: "Add Note" });
  };
  await act(async () => page(["task:write"]));
  expect(await more()).toBeTruthy();
  cleanup();
  await act(async () => page(["assigned-task:write"]));
  expect(await more()).toBeTruthy();
  cleanup();
  await act(async () => page(["task:write", "assigned-task:write"]));
  expect(await more()).toBeNull();
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in its fields", async () => {
  await expectTypingKept(<PageFixture />);
});
