// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
/** Reading the page again: done at once, unless a test holds it (`refreshing.until`). */
const refreshing = vi.hoisted(() => ({ until: Promise.resolve() }));
vi.mock("@sharadox/platform-web-library/page-refresh", () => ({
  usePageRefresh: () => () => {
    navigation.refresh();
    return refreshing.until;
  },
}));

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
  refreshing.until = Promise.resolve();
  navigation.refresh.mockReset();
  navigation.replace.mockReset();
});
afterEach(cleanup);

const UPHOLSTERY = "0190aa00-0000-7000-8000-00000000000a";
const SEWING = "0190aa00-0000-7000-8000-00000000000b";
const JOB = "0190aa00-0000-7000-8000-000000000001";
const OTHER_JOB = "0190aa00-0000-7000-8000-000000000002";
const CLIENT = "0190aa00-0000-7000-8000-0000000000c1";
const WORK = {
  upholstery: "0190aa00-0000-7000-8000-0000000000e1",
  sewing: "0190aa00-0000-7000-8000-0000000000e2",
  carpentry: "0190aa00-0000-7000-8000-0000000000e3",
};
const NILSON = "0190aa00-0000-7000-8000-0000000000f1";
const GRACA = "0190aa00-0000-7000-8000-0000000000f2";

const entry = (id: string, fields: Partial<FeedEntry["task"]>, more: Partial<FeedEntry> = {}): FeedEntry =>
  ({
    task: {
      id,
      taskTypeId: UPHOLSTERY,
      jobId: JOB,
      jobNumber: "1012",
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
      jobNumber: "1013",
      clientId: "c2",
      itemId: "item-2",
    }),
  ],
  next: [entry("blocked-task", { state: "blocked" }, { priority: 1 })],
  onHold: [entry("lowered-task", { state: "on-hold" }, { priority: -1 })],
  assignedToOthers: [entry("covered-task", { taskTypeId: "0190aa00-0000-7000-8000-00000000000c" })],
};
const NAMES = {
  taskTypes: { [UPHOLSTERY]: "Upholstery", [SEWING]: "Sewing" },
  workTypes: { [WORK.upholstery]: "Upholstery", [WORK.sewing]: "Sewing", [WORK.carpentry]: "Carpentry" },
  items: { "item-1": "Sofa" },
};
/** The person's own work types, as `feed-read` answers them by default. */
const OWN = [WORK.upholstery, WORK.carpentry];

const feedAnswer = Promise.resolve({ feed: FEED, names: NAMES, workTypeIds: OWN });
const clientNames = Promise.resolve({});
const noTimer = Promise.resolve(null);
const yes = Promise.resolve(true);

const draw = async (properties: Partial<FeedBoardProperties> = {}) => {
  const perform = vi.fn(async () => ({ result: null }));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedBoard
          locale="en"
          perform={perform}
          feed={Promise.resolve({ feed: FEED, names: NAMES, workTypeIds: OWN })}
          clients={Promise.resolve({ [CLIENT]: "Maria Fernandes", c2: "Ana Costa" })}
          workTypes={Promise.resolve(Object.values(WORK))}
          people={Promise.resolve({ [NILSON]: "Nilson Tavares", [GRACA]: "Graça Magalhães" })}
          timer={Promise.resolve(null)}
          mayTime={yes}
          mayPutFirst={yes}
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
const shown = () => [...document.querySelectorAll("section p")].map((paragraph) => paragraph.textContent);
const chipsIn = (name: string) =>
  [...screen.getByRole("group", { name }).querySelectorAll("button")].map((button) => button.textContent);
const pressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed");
const click = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));
const clickWorkType = (name: string) =>
  act(async () =>
    fireEvent.click(within(screen.getByRole("group", { name: "Work Types" })).getByRole("button", { name })),
  );

test("the feed with its filters: work types, then task types, jobs, named clients, people and priorities", async () => {
  await draw();
  expect(chipsIn("Work Types")).toEqual(["Every Work Type", "Carpentry", "Sewing", "Upholstery"]);
  expect(chipsIn("Filters")).toEqual([
    "Sewing",
    "Upholstery",
    "1012",
    "1013",
    "Ana Costa",
    "Maria Fernandes",
    "Graça Magalhães",
    "Nilson Tavares",
    "Urgent",
    "Higher Priority",
    "Lower Priority",
  ]);
  expect(screen.getByText("Showing your work types: Carpentry, Upholstery.")).toBeTruthy();
  expect(shown()).toEqual(["started-task", "sewing-task", "blocked-task", "lowered-task", "covered-task"]);
  expect([...document.querySelectorAll("section:has(h2)")].map((section) => section.id)).toEqual([
    "now",
    "next",
    "on-hold",
    "assigned-to-others",
    "",
  ]);
  expect(view.last!.names).toBe(NAMES);
  expect(view.last!.jobHref).toBe("/en/job/");
});

test("the rarer filters fold under More Filters (open once one is on), so the tasks come first on a phone", async () => {
  await draw();
  const more = screen.getByText("More Filters").closest("details")!;
  expect(more.open).toBe(false);
  expect(more.textContent).toContain("Urgent");
  expect(more.textContent).toContain("Deadline");
  cleanup();
  await draw({ filter: { ...EMPTY_FEED_FILTER, urgent: true } });
  const on = screen.getByText("More Filters · 1").closest("details")!;
  expect(on.open).toBe(true);
});

test("compact (a home): the person's own tasks without the filters, and nothing of others'", async () => {
  await draw({ compact: true });
  expect(screen.queryByRole("group", { name: "Work Types" })).toBeNull();
  expect(screen.queryByRole("group", { name: "Filters" })).toBeNull();
  const feed = await view.last!.feed;
  expect(feed.assignedToOthers).toEqual([]);
  expect(feed.now.length).toBeGreaterThan(0);
});

test("the work types the feed shows are the chips on: the person's own by default, every one, or the chosen ones", async () => {
  const on = () =>
    within(screen.getByRole("group", { name: "Work Types" }))
      .getAllByRole("button", { pressed: true })
      .map((button) => button.textContent);
  // By default the person's own (Carpentry, Upholstery) are on, as the line says, with no Clear that changes nothing.
  await draw();
  expect(on()).toEqual(["Carpentry", "Upholstery"]);
  expect(pressed("Every Work Type")).toBe("false");
  expect(screen.queryByRole("button", { name: "Your Work Types" })).toBeNull();
  // Turning on another adds it to those shown; turning one off takes it from them.
  await clickWorkType("Sewing");
  expect(navigation.replace).toHaveBeenLastCalledWith(
    `/en/feed?work-type=${WORK.upholstery},${WORK.carpentry},${WORK.sewing}`,
    { scroll: false },
  );
  cleanup();
  await draw();
  await clickWorkType("Carpentry");
  expect(navigation.replace).toHaveBeenLastCalledWith(`/en/feed?work-type=${WORK.upholstery}`, { scroll: false });
  cleanup();
  // feed-read showing every work type: Every Work Type is on.
  await draw({ feed: Promise.resolve({ feed: FEED, names: NAMES, workTypeIds: null }) });
  expect(on()).toEqual(["Every Work Type"]);
});

test("work types: chosen ones, or every one, kept in the address; clearing goes back to the person's own", async () => {
  await draw({ filter: { ...EMPTY_FEED_FILTER, workTypeIds: [WORK.carpentry] } });
  await clickWorkType("Sewing");
  await clickWorkType("Carpentry");
  expect(navigation.replace).toHaveBeenLastCalledWith(`/en/feed?work-type=${WORK.sewing}`, { scroll: false });
  await click("Every Work Type");
  expect(pressed("Every Work Type")).toBe("true");
  const group = within(screen.getByRole("group", { name: "Work Types" }));
  expect(group.getAllByRole("button", { pressed: true }).map((button) => button.textContent)).toEqual([
    "Every Work Type",
  ]);
  expect(navigation.replace).toHaveBeenLastCalledWith("/en/feed?every-work-type=true", { scroll: false });
  await clickWorkType("Carpentry");
  expect(pressed("Every Work Type")).toBe("false");
  expect(navigation.replace).toHaveBeenLastCalledWith(`/en/feed?work-type=${WORK.carpentry}`, { scroll: false });
  await click("Your Work Types");
  expect(navigation.replace).toHaveBeenLastCalledWith("/en/feed", { scroll: false });
});

test("which work types the feed shows, as feed-read answered", async () => {
  await draw({
    feed: Promise.resolve({ feed: FEED, names: NAMES, workTypeIds: [WORK.sewing, "gone"] }),
    filter: { ...EMPTY_FEED_FILTER, workTypeIds: [WORK.sewing] },
  });
  expect(screen.getByText("Showing these work types: Sewing.")).toBeTruthy();
  cleanup();
  await draw({ feed: Promise.resolve({ feed: FEED, names: NAMES, workTypeIds: null }) });
  expect(screen.getByText("Showing every work type.")).toBeTruthy();
  cleanup();
  // A feed made by hand, without work types: no line, and the chips come from the list alone.
  await draw({
    feed: Promise.resolve({ feed: FEED, names: { taskTypes: NAMES.taskTypes, items: NAMES.items } }),
    workTypes: Promise.resolve([WORK.sewing]),
  });
  expect(screen.queryByText(/^Showing/)).toBeNull();
  expect(chipsIn("Work Types")).toEqual(["Every Work Type", WORK.sewing]);
});

test("task types, jobs, clients, people, urgency and priority go to the address (feed-read narrows them)", async () => {
  await draw();
  await clickWorkType("Sewing");
  // The task type's chip, not the work type's: the second "Sewing".
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Sewing" })[1]!));
  await click("1012");
  await click("Maria Fernandes");
  await click("Nilson Tavares");
  await click("Urgent");
  await click("Higher Priority");
  expect(navigation.replace).toHaveBeenLastCalledWith(
    `/en/feed?work-type=${WORK.upholstery},${WORK.carpentry},${WORK.sewing}&task-type=${SEWING}&job=${JOB}&client=${CLIENT}&person=${NILSON}&urgent=true&priority=higher`,
    { scroll: false },
  );
  expect(shown()).toHaveLength(5);
  await click("Lower Priority");
  expect(pressed("Higher Priority")).toBe("false");
  expect(shown()).toEqual(["lowered-task"]);
  await click("Clear Filters");
  expect(navigation.replace).toHaveBeenLastCalledWith(
    `/en/feed?work-type=${WORK.upholstery},${WORK.carpentry},${WORK.sewing}`,
    {
      scroll: false,
    },
  );
});

test("by deadline, in the page; nothing matching says so", async () => {
  await draw();
  await click("Deadline");
  expect(shown()).toEqual(["started-task"]);
  await click("Lower Priority");
  expect(screen.getByRole("heading", { name: "Nothing Matches" })).toBeTruthy();
});

test("a filter from the address shows chosen; a job no longer in the feed still clears", async () => {
  await draw({
    filter: { ...EMPTY_FEED_FILTER, urgent: true, jobIds: ["0190aa00-0000-7000-8000-0000000000ff"] },
    feed: Promise.resolve({ feed: { now: [], next: [], onHold: [], assignedToOthers: [] }, names: NAMES }),
  });
  expect(pressed("Urgent")).toBe("true");
  expect(screen.getByRole("heading", { name: "Nothing Matches" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Clear Filters" })).toBeTruthy();
});

test("a new address (a shared link, Back) replaces the filter shown; chips seen stay to choose more", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  const board = (filter: typeof EMPTY_FEED_FILTER, feed = feedAnswer) => (
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <FeedBoard
        locale="en"
        perform={perform}
        feed={feed}
        clients={clientNames}
        workTypes={Promise.resolve([])}
        people={Promise.resolve({})}
        timer={noTimer}
        mayTime={yes}
        mayPutFirst={yes}
        filter={filter}
      />
    </ToastProvider>
  );
  const { rerender } = await act(async () => render(board(EMPTY_FEED_FILTER)));
  const narrowed = Promise.resolve({
    feed: { now: [FEED.now[1]!], next: [], onHold: [], assignedToOthers: [] },
    names: NAMES,
    workTypeIds: OWN,
  });
  await act(async () => rerender(board({ ...EMPTY_FEED_FILTER, jobIds: [OTHER_JOB] }, narrowed)));
  expect(shown()).toEqual(["sewing-task"]);
  expect(pressed("1013")).toBe("true");
  expect(pressed("1012")).toBe("false");
});

test("each change goes through the registry by name, and the page's data is read again once done", async () => {
  const perform = await draw();
  const actions = view.last!;
  expect(await actions.onStart("t")).toBeNull();
  expect(await actions.onFinish("t")).toBeNull();
  expect(await actions.onHold("t", "No fabric yet")).toBeNull();
  expect(await actions.onResume("t")).toBeNull();
  expect(await actions.onPutFirst!("t")).toBeNull();
  expect(perform.mock.calls).toEqual([
    ["task-start", { taskId: "t" }],
    ["task-finish", { taskId: "t" }],
    ["task-hold", { taskId: "t", reason: "No fabric yet" }],
    ["task-resume", { taskId: "t" }],
    ["task-first-put", { taskId: "t" }],
  ]);
  expect(navigation.refresh).toHaveBeenCalledTimes(5);
});

test("Put First only for those who may set priorities: otherwise the feed offers none", async () => {
  await draw({ mayPutFirst: Promise.resolve(false) });
  expect(view.last!.onPutFirst).toBeUndefined();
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
    job: "1012",
  });
  await view.last!.onTimerStart!("sewing-task");
  expect(heard[1]).toMatchObject({ task: "Sewing", item: null, job: "1013" });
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
  await act(async () => render(<FeedBoardFallback locale="pt" feed={new Promise(() => {})} />));
  expect(screen.getByRole("button", { name: "Prazo" })).toHaveProperty("disabled", true);
  expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
  expect(view.last!.locale).toBe("pt");
  expect(await view.last!.onStart("t")).toBeNull();
  expect(await view.last!.onFinish("t")).toBeNull();
  expect(await view.last!.onHold("t", "")).toBeNull();
  expect(await view.last!.onResume("t")).toBeNull();
  expect(view.last!.onPutFirst).toBeUndefined();
});

test("the feed's skeleton waits on one promise, the same at every render (a new one each time never settles in a browser)", async () => {
  const feed = Promise.resolve({ feed: FEED, names: NAMES, workTypeIds: OWN });
  const { rerender } = await act(async () => render(<FeedBoardFallback locale="en" feed={feed} />));
  const first = view.last!.feed;
  await act(async () => rerender(<FeedBoardFallback locale="en" feed={feed} />));
  expect(view.last!.feed).toBe(first);
  expect(await first).toBe(FEED);
});

test("each task's materials under it (renderMaterials), once they come in; a task without any shows none", async () => {
  await draw({
    materials: Promise.resolve({
      "started-task": [
        { name: "Linen Fabric, Natural", quantity: "6 m", state: "arrived", warehouse: "Workshop", code: "F-03" },
      ],
    }),
  });
  const drawMaterials = view.last!.renderMaterials!;
  const { container } = await act(async () =>
    render(
      <>
        {drawMaterials(FEED.now[0]!.task)}
        {drawMaterials(FEED.now[1]!.task)}
      </>,
    ),
  );
  const group = within(container).getByRole("group", { name: "Materials" });
  expect(within(group).getByRole("group", { name: "Linen Fabric, Natural" }).textContent).toContain("Workshop · F-03");
  expect(within(container).getAllByRole("group", { name: "Materials" })).toHaveLength(1);
});

test("each task's notes under it with their authors, beside its materials (More's Add Note shows there)", async () => {
  await draw({
    notes: Promise.resolve({
      "started-task": [
        {
          id: "n1",
          taskId: "started-task",
          text: "Seam checked.",
          createdAt: "2027-01-04T10:00:00.000Z",
          author: "Nilson Tavares",
        },
      ],
    }),
  });
  const drawExtras = view.last!.renderMaterials!;
  const { container } = await act(async () =>
    render(
      <>
        {drawExtras(FEED.now[0]!.task)}
        {drawExtras(FEED.now[1]!.task)}
      </>,
    ),
  );
  const notes = within(container).getByRole("list", { name: "Notes" });
  expect(within(notes).getByText("Seam checked.")).toBeTruthy();
  expect(within(notes).getByText("Nilson Tavares · 4 January 2027")).toBeTruthy();
  expect(within(container).getAllByRole("list", { name: "Notes" })).toHaveLength(1);
  expect(within(container).queryByRole("group", { name: "Materials" })).toBeNull();
});

test("without materials: the feed draws none", async () => {
  await draw();
  expect(view.last!.renderMaterials).toBeUndefined();
});

test("the feed's skeleton takes the feed as the server sends it (a thenable whose then answers nothing)", async () => {
  const { flightThenable } = await import("@sharadox/platform-web-library/test-fixture/flight-thenable");
  await act(async () =>
    render(<FeedBoardFallback locale="en" feed={flightThenable({ feed: FEED, names: NAMES, workTypeIds: OWN })} />),
  );
  expect(await view.last!.feed).toBe(FEED);
});

test("Add Note only for those who may write the task: task-update with the note, and the page's data read again", async () => {
  const perform = await draw({ mayNote: yes });
  expect(await view.last!.onNoteAdd!("t", "Use the blue thread.")).toBeNull();
  expect(perform).toHaveBeenCalledWith("task-update", { taskId: "t", note: "Use the blue thread." });
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
  cleanup();
  await draw({ mayNote: Promise.resolve(false) });
  expect(view.last!.onNoteAdd).toBeUndefined();
  cleanup();
  await draw();
  expect(view.last!.onNoteAdd).toBeUndefined();
});

test("a change answers (and its notification shows) only once the page's data, read again, is drawn", async () => {
  await draw({ mayNote: yes });
  let drawn: () => void = () => {};
  refreshing.until = new Promise((resolve) => (drawn = resolve));
  let answered = false;
  const answer = view.last!.onNoteAdd!("t", "Use the blue thread.").then((given) => {
    answered = true;
    return given;
  });
  await vi.waitFor(() => expect(navigation.refresh).toHaveBeenCalledTimes(1));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(answered).toBe(false);
  drawn();
  expect(await answer).toBeNull();
});
