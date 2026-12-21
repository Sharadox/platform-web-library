// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { EMPTY_FEED_FILTER } from "@sharadox/platform-web-library/feed-filter-read";
import { TIMER_EVENT } from "@sharadox/platform-web-library/timer-announce";
import type { FeedViewProperties } from "@sharadox/work-web-library/feed-view/type";
import type { DateRangeProperties } from "@sharadox/interface-web-library/date-range/type";
import type { Feed, FeedEntry } from "@sharadox/work-web-library/feed-order/type";
import type { FeedBoardProperties } from "@sharadox/platform-web-library/feed-board/type";

const navigation = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation, usePathname: () => "/en/feed" }));

/** The work library's feed, drawn plainly: its sections as it names them, and its props kept to call. */
const view = vi.hoisted(() => ({ last: undefined as FeedViewProperties | undefined }));
vi.mock("@sharadox/work-web-library/feed-view", async () => {
  const { Suspense, use } = await import("react");
  const names = { now: "Now", next: "Next", onHold: "On Hold", assignedToOthers: "Assigned to Others" } as const;
  const Loaded = (properties: FeedViewProperties) => {
    const feed = use(properties.feed);
    return (
      <div>
        {(Object.keys(names) as (keyof typeof names)[])
          .filter((key) => feed[key].length > 0)
          .map((key) => (
            <section key={key}>
              <h2>{names[key]}</h2>
              {feed[key].map((entry) => (
                <p key={entry.task.id}>{entry.task.id}</p>
              ))}
            </section>
          ))}
        <section>
          <h2>Elsewhere</h2>
        </section>
      </div>
    );
  };
  const Shown = (properties: FeedViewProperties) => {
    view.last = properties;
    return (
      <Suspense fallback={<span>Loading…</span>}>
        <Loaded {...properties} />
      </Suspense>
    );
  };
  return { FeedView: Shown };
});
vi.mock("@sharadox/interface-web-library/date-range", () => ({
  DateRange: ({ label, onChange, disabled }: DateRangeProperties) => (
    <button type="button" disabled={disabled} onClick={() => onChange?.({ start: "2027-01-01", end: "2027-01-31" })}>
      {label}
    </button>
  ),
}));

const { FeedBoard, FeedBoardFallback } = await import("@sharadox/platform-web-library/feed-board");

beforeEach(() => {
  navigation.refresh.mockReset();
  navigation.replace.mockReset();
});
afterEach(cleanup);

const UPHOLSTERY = "0190aa00-0000-7000-8000-00000000000a";
const SEWING = "0190aa00-0000-7000-8000-00000000000b";
const JOB = "0190aa00-0000-7000-8000-000000000001";
const OTHER_JOB = "0190aa00-0000-7000-8000-000000000002";
const CLIENT = "0190aa00-0000-7000-8000-0000000000c1";

const entry = (id: string, fields: Partial<FeedEntry["task"]>, more: Partial<FeedEntry> = {}): FeedEntry =>
  ({
    task: {
      id,
      taskTypeId: UPHOLSTERY,
      jobId: JOB,
      jobNumber: "LPD-2027-0012",
      clientId: CLIENT,
      itemId: "item-1",
      state: "ready",
      ...fields,
    },
    priority: 0,
    deadline: null,
    urgent: false,
    blockers: [],
    ...more,
  }) as FeedEntry;

const FEED: Feed = {
  now: [
    entry("started-task", { state: "started" }, { urgent: true, deadline: "2027-01-05" }),
    entry("sewing-task", {
      taskTypeId: SEWING,
      jobId: OTHER_JOB,
      jobNumber: "LPD-2027-0013",
      clientId: "c2",
      itemId: "item-2",
    }),
  ],
  next: [entry("blocked-task", { state: "blocked" }, { priority: 1 })],
  onHold: [],
  assignedToOthers: [entry("covered-task", { taskTypeId: "0190aa00-0000-7000-8000-00000000000c" })],
};
const NAMES = { taskTypes: { [UPHOLSTERY]: "Upholstery", [SEWING]: "Sewing" }, items: { "item-1": "Sofa" } };

const feedAnswer = Promise.resolve({ feed: FEED, names: NAMES });
const clientNames = Promise.resolve({});
const noTimer = Promise.resolve(null);

const draw = async (properties: Partial<FeedBoardProperties> = {}) => {
  const perform = vi.fn(async () => ({ result: null }));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedBoard
          locale="en"
          perform={perform}
          feed={Promise.resolve({ feed: FEED, names: NAMES })}
          clients={Promise.resolve({ [CLIENT]: "Maria Fernandes", c2: "Ana Costa" })}
          timer={Promise.resolve(null)}
          mayTime={Promise.resolve(true)}
          staffMemberId="staff-1"
          filter={EMPTY_FEED_FILTER}
          jobHref="/en/job/"
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return perform;
};
const shown = () => screen.getAllByRole("paragraph").map((paragraph) => paragraph.textContent);

test("the feed with its filters: work types, jobs, named clients, priorities and people; sections are jump targets", async () => {
  await draw();
  const chips = screen.getByRole("group", { name: "Filters" });
  expect([...chips.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
    "Sewing",
    "Upholstery",
    "LPD-2027-0012",
    "LPD-2027-0013",
    "Ana Costa",
    "Maria Fernandes",
    "Urgent",
    "Higher Priority",
    "Lower Priority",
    "For Me",
    "Assigned to Others",
  ]);
  expect(shown()).toEqual(["started-task", "sewing-task", "blocked-task", "covered-task"]);
  expect([...document.querySelectorAll("section:has(h2)")].map((section) => section.id)).toEqual([
    "now",
    "next",
    "assigned-to-others",
    "",
  ]);
  expect(view.last!.names).toBe(NAMES);
  expect(view.last!.jobHref).toBe("/en/job/");
});

test("a chip narrows the feed at once and keeps the filter in the address", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Sewing" })));
  expect(shown()).toEqual(["sewing-task"]);
  expect(navigation.replace).toHaveBeenLastCalledWith(`/en/feed?work-type=${SEWING}`, { scroll: false });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Clear Filters" })));
  expect(shown()).toHaveLength(4);
  expect(navigation.replace).toHaveBeenLastCalledWith("/en/feed", { scroll: false });
});

test("one person at a time; jobs, clients and priorities narrow too", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "For Me" })));
  expect(shown()).toEqual(["started-task", "sewing-task", "blocked-task"]);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Assigned to Others" })));
  expect(screen.getByRole("button", { name: "For Me" }).getAttribute("aria-pressed")).toBe("false");
  expect(shown()).toEqual(["covered-task"]);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Assigned to Others" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "LPD-2027-0012" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Maria Fernandes" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Higher Priority" })));
  expect(shown()).toEqual(["blocked-task"]);
  expect(navigation.replace).toHaveBeenLastCalledWith(`/en/feed?job=${JOB}&client=${CLIENT}&priority=higher`, {
    scroll: false,
  });
});

test("by deadline; nothing matching says so", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Deadline" })));
  expect(shown()).toEqual(["started-task"]);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Lower Priority" })));
  expect(screen.getByRole("heading", { name: "Nothing Matches" })).toBeTruthy();
});

test("a filter from the address shows chosen, even a job no longer in the feed", async () => {
  await draw({
    filter: { ...EMPTY_FEED_FILTER, workTypeIds: [UPHOLSTERY], jobIds: ["0190aa00-0000-7000-8000-0000000000ff"] },
  });
  expect(screen.getByRole("button", { name: "Upholstery" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("heading", { name: "Nothing Matches" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Clear Filters" })).toBeTruthy();
});

test("a new address (a shared link, Back) replaces the filter shown", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  const board = (filter: typeof EMPTY_FEED_FILTER) => (
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <FeedBoard
        locale="en"
        perform={perform}
        feed={feedAnswer}
        clients={clientNames}
        timer={noTimer}
        mayTime={noTimer.then(() => true)}
        filter={filter}
      />
    </ToastProvider>
  );
  const { rerender } = await act(async () => render(board(EMPTY_FEED_FILTER)));
  expect(shown()).toHaveLength(4);
  await act(async () => rerender(board({ ...EMPTY_FEED_FILTER, person: "others" })));
  expect(shown()).toEqual(["covered-task"]);
});

test("each change goes through the registry by name, and the page's data is read again once done", async () => {
  const perform = await draw();
  const actions = view.last!;
  expect(await actions.onStart("t")).toBeNull();
  expect(await actions.onFinish("t")).toBeNull();
  expect(await actions.onHold("t", "No fabric yet")).toBeNull();
  expect(await actions.onResume("t")).toBeNull();
  expect(await actions.onPutFirst("t")).toBeNull();
  expect(perform.mock.calls).toEqual([
    ["task-start", { taskId: "t" }],
    ["task-finish", { taskId: "t" }],
    ["task-hold", { taskId: "t", reason: "No fabric yet" }],
    ["task-resume", { taskId: "t" }],
    ["task-first-put", { taskId: "t" }],
  ]);
  expect(navigation.refresh).toHaveBeenCalledTimes(5);
});

test("a refused change is answered as the work library's screens take it, and nothing is read again", async () => {
  await draw({ perform: vi.fn(async () => ({ reason: "task-blocked" })) });
  expect(await view.last!.onStart("t")).toEqual({ reason: "task-blocked" });
  expect(navigation.refresh).not.toHaveBeenCalled();
});

test("Start Timer starts the person's timer and shows it on top at once; refused, it goes again", async () => {
  const heard: unknown[] = [];
  const listen = (event: Event) => heard.push((event as CustomEvent).detail);
  window.addEventListener(TIMER_EVENT, listen);
  const perform = await draw();
  expect(await view.last!.onTimerStart!("started-task")).toBeNull();
  expect(perform).toHaveBeenCalledWith("time-entry-start", { taskId: "started-task", staffMemberId: "staff-1" });
  expect(heard[0]).toMatchObject({
    staffMemberId: "staff-1",
    taskId: "started-task",
    jobId: JOB,
    task: "Upholstery",
    item: "Sofa",
    job: "LPD-2027-0012",
  });
  await view.last!.onTimerStart!("sewing-task");
  expect(heard[1]).toMatchObject({ task: "Sewing", item: null, job: "LPD-2027-0013" });
  await view.last!.onTimerStart!("covered-task");
  expect(heard[2]).toMatchObject({ task: null, item: "Sofa" });
  cleanup();
  heard.length = 0;
  await draw({ perform: vi.fn(async () => ({ reason: "time-entry-running" })) });
  expect(await view.last!.onTimerStart!("unknown-task")).toEqual({ reason: "time-entry-running" });
  expect(heard).toHaveLength(2);
  expect(heard[0]).toMatchObject({ task: null, item: null, job: null });
  expect(heard[1]).toBeNull();
  window.removeEventListener(TIMER_EVENT, listen);
});

test("no Start Timer without the person's staff member or the way to record time", async () => {
  await draw({ staffMemberId: undefined });
  expect(view.last!.onTimerStart).toBeUndefined();
  cleanup();
  await draw({ mayTime: Promise.resolve(false) });
  expect(view.last!.onTimerStart).toBeUndefined();
});

test("while the feed is on its way: the filters, accepting nothing, and the feed's own skeleton", async () => {
  await act(async () => render(<FeedBoardFallback locale="pt" />));
  expect(screen.getByRole("button", { name: "Prazo" })).toHaveProperty("disabled", true);
  expect(view.last!.locale).toBe("pt");
  expect(await view.last!.onStart("t")).toBeNull();
  expect(await view.last!.onFinish("t")).toBeNull();
  expect(await view.last!.onHold("t", "")).toBeNull();
  expect(await view.last!.onResume("t")).toBeNull();
  expect(await view.last!.onPutFirst("t")).toBeNull();
});
