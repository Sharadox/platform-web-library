// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { JOB_LIST_STAGES, JobListPage } from "@sharadox/platform-web-library/job-list-page";
import { ANA, createJobScreen, HOTEL, jobResults, JOBS, RUI } from "../test-fixture/job-fixture";
import type { JobScreenOptions } from "../test-fixture/job-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const push = vi.fn();
const replace = vi.fn();
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh, replace }), usePathname: () => "/en/job" }));
/** A browser where the end of every list is in sight at once, so each next page is read. */
class InSight {
  readonly callback: (entries: { isIntersecting: boolean; target: Element }[]) => void;
  constructor(callback: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
    this.callback = callback;
  }
  observe(target: Element) {
    this.callback([{ isIntersecting: true, target }]);
  }
  unobserve() {}
  disconnect() {}
}
afterEach(() => {
  cleanup();
  push.mockClear();
  vi.unstubAllGlobals();
});

const open = async (options: JobScreenOptions = {}, stage?: string) => {
  const jobScreen = createJobScreen(options);
  await act(async () => {
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <JobListPage screen={jobScreen} {...(stage ? { stage } : {})} />
      </ToastProvider>,
    );
  });
  return jobScreen;
};
/** The one table of the stage shown, named after its stage. */
const section = () =>
  screen.getByRole("region", {
    name: /^(Open Jobs|Drafts|Quoted|Accepted and Booked|In Progress|Delivered|Closed|Canceled)$/,
  });

test("the stages a table shows, in a job's order: open jobs first, then each stage, in both languages", () => {
  expect(JOB_LIST_STAGES.map((one) => one.key)).toEqual([
    "open",
    "draft",
    "quoted",
    "accepted-booked",
    "in-progress",
    "delivered",
    "closed",
    "canceled",
  ]);
  expect(JOB_LIST_STAGES[0]!.label).toEqual({ en: "Open Jobs", pt: "Trabalhos Abertos" });
  expect(JOB_LIST_STAGES[0]!.states).toEqual(["accepted", "booked", "in-progress", "delivered"]);
  expect(JOB_LIST_STAGES.filter((one) => !one.open).map((one) => one.key)).toEqual([
    "draft",
    "quoted",
    "closed",
    "canceled",
  ]);
});

test("one table, the open jobs first (no stack of sections), each leading to its page, its state beside it", async () => {
  vi.stubGlobal("IntersectionObserver", InSight);
  await open();
  const table = section();
  await within(table).findAllByText("2027-0012");
  expect(within(table).getAllByText("2027-0013").length).toBeGreaterThan(0);
  expect(within(table).getAllByText("2027-0009").length).toBeGreaterThan(0);
  expect(within(table).queryAllByText("2027-0015")).toHaveLength(0);
  expect(within(table).getAllByText("Booked").length).toBeGreaterThan(0);
  const link = within(table).getAllByRole("link", { name: "2027-0012" })[0]!;
  expect(link.getAttribute("href")).toBe("/en/job/01940000-0000-7000-8000-00000000b012");
  // One table, besides the notifications' region.
  expect(screen.getAllByRole("region").filter((one) => one.tagName === "SECTION" && one.id)).toHaveLength(1);
  expect(section().textContent).toContain("Jobs being worked on");
});

test("the stage select shows another stage's jobs, kept in the address (no full reload)", async () => {
  await open({}, "draft");
  const table = section();
  expect((await within(table).findAllByText("Ana Margarida Ferreira dos Santos")).length).toBeGreaterThan(0);
  expect(within(table).getAllByText("2027-0015").length).toBeGreaterThan(0);
  // One state: no State column.
  expect(within(table).queryAllByText("Draft")).toHaveLength(0);
  const stage = screen.getByRole("combobox", { name: "Stage" });
  await waitFor(() => expect(stage.textContent).toBe("Drafts"));
  fireEvent.click(stage);
  fireEvent.click(screen.getByRole("option", { name: "Quoted" }));
  expect(replace).toHaveBeenCalledWith("/en/job?stage=quoted", { scroll: false });
  fireEvent.click(stage);
  fireEvent.click(screen.getByRole("option", { name: "Open Jobs" }));
  expect(replace).toHaveBeenLastCalledWith("/en/job", { scroll: false });
});

test("compact rows: fewer pixels each, more jobs in sight, remembered on this browser", async () => {
  localStorage.clear();
  await open();
  const compact = screen.getByRole("button", { name: "Compact Rows" });
  expect(compact.getAttribute("aria-pressed")).toBe("false");
  expect(section().querySelector("[data-density]")!.getAttribute("data-density")).toBe("comfortable");
  fireEvent.click(compact);
  expect(compact.getAttribute("aria-pressed")).toBe("true");
  expect(section().querySelector("[data-density]")!.getAttribute("data-density")).toBe("compact");
  expect(localStorage.getItem("platform-job-density")).toBe("compact");
  cleanup();
  await open();
  expect(screen.getByRole("button", { name: "Compact Rows" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Compact Rows" }));
  expect(localStorage.getItem("platform-job-density")).toBe("comfortable");
});

test("searches by number or title, and by the clients the words name; refused client searches still search", async () => {
  await open({}, "draft");
  await within(section()).findAllByText("2027-0015");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "Hotel" } });
  await waitFor(() => expect(within(section()).getAllByText("No Jobs Match").length).toBeGreaterThan(0));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "curtains" } });
  expect((await within(section()).findAllByText("2027-0015")).length).toBeGreaterThan(0);
  expect(within(section()).queryAllByText("2027-0016")).toHaveLength(0);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "" } });
  await waitFor(() => expect(within(section()).getAllByText("2027-0016").length).toBeGreaterThan(0));
});

test("a search that finds a full page says only the first are shown, and refused reads show nothing", async () => {
  await open(
    {
      results: {
        "party-list": () => {
          throw new Error("authorization");
        },
        "job-list": (input: unknown) => {
          const { state, search } = input as { state?: string; search?: string };
          if (search && state === "closed") throw new Error("authorization");
          return {
            items: state === "draft" ? JOBS.draft : [],
            nextCursor: search && state === "draft" ? "more" : null,
          };
        },
      },
    },
    "draft",
  );
  await within(section()).findAllByText("2027-0015");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "2027" } });
  expect(await within(section()).findByText(/Showing the first 100/)).toBeTruthy();
  cleanup();
  await open(
    {
      results: {
        "job-list": (input: unknown) => {
          const { search } = input as { search?: string };
          if (search) throw new Error("authorization");
          return { items: JOBS.closed, nextCursor: null };
        },
      },
    },
    "closed",
  );
  await within(section()).findAllByText("2027-0005");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "2027" } });
  await waitFor(() => expect(within(section()).getAllByText("No Jobs Match").length).toBeGreaterThan(0));
});

test("the chips keep only jobs with a deadline, or with a priority; the columns sort", async () => {
  await open();
  await within(section()).findAllByText("2027-0012");
  fireEvent.click(screen.getByRole("button", { name: "With a Deadline" }));
  await waitFor(() => expect(within(section()).queryAllByText("2027-0011")).toHaveLength(0));
  expect(within(section()).getAllByText("2027-0013").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "With a Deadline" }));
  fireEvent.click(screen.getByRole("button", { name: "With a Priority" }));
  await waitFor(() => expect(within(section()).queryAllByText("2027-0013")).toHaveLength(0));
  expect(within(section()).getAllByText("2027-0012").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "With a Priority" }));
  const table = section();
  await within(table).findAllByText("2027-0013");
  for (const column of ["Deadline", "Priority"])
    for (let times = 0; times < 2; times++) fireEvent.click(within(table).getAllByRole("button", { name: column })[0]!);
  const rows = within(table).getAllByRole("row").slice(1);
  expect(rows[0]!.textContent).toContain("2027-0012");
});

test("pages on to the next jobs and names their clients; a stage that can't be read says so", async () => {
  vi.stubGlobal("IntersectionObserver", InSight);
  const first = JOBS.draft!.slice(0, 1).map((job) => ({ ...job, clientPartyId: ANA }));
  const next = [{ ...JOBS.draft![1]!, clientPartyId: RUI }];
  const results = {
    "job-list": (input: unknown) => {
      const { state, cursor } = input as { state?: string; cursor?: string };
      if (state === "closed") throw new Error("authorization");
      if (state !== "draft") return { items: [], nextCursor: null };
      return cursor ? { items: next, nextCursor: null } : { items: first, nextCursor: "page-2" };
    },
  };
  await open({ results }, "draft");
  expect((await within(section()).findAllByText("Rui Costa")).length).toBeGreaterThan(0);
  expect(within(section()).getAllByText("2027-0016").length).toBeGreaterThan(0);
  cleanup();
  await open({ results }, "closed");
  expect(await within(section()).findByText(/couldn't be loaded/)).toBeTruthy();
  cleanup();
  await open({ results }, "quoted");
  expect((await within(section()).findAllByText("No Jobs Here")).length).toBeGreaterThan(0);
  void HOTEL;
});

test("Add Job: choose a client and type a title, then the new job opens", async () => {
  const jobScreen = await open({ changes: { "job-create": { jobId: "new", number: "2027-0017" } } });
  const add = await screen.findByRole("button", { name: "Add Job" });
  await waitFor(() => expect((add as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(add);
  const dialog = screen.getByRole("dialog", { name: "Add a Job" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create and Open" }));
  expect(within(dialog).getByText("Choose a client first.")).toBeTruthy();
  expect(within(dialog).getByText("Type a title.")).toBeTruthy();
  fireEvent.change(within(dialog).getByRole("searchbox", { name: "Search Clients" }), { target: { value: "ana" } });
  const ana = await within(dialog).findByRole("button", {
    name: "Ana Margarida Ferreira dos Santos · administration+ana@sharadox.com",
  });
  fireEvent.click(ana);
  expect(ana.getAttribute("aria-pressed")).toBe("true");
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Title" }), { target: { value: " New sofa " } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create and Open" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/en/job/new"));
  expect(jobScreen.performed.at(-1)).toEqual({ name: "job-create", input: { clientPartyId: ANA, title: "New sofa" } });
  expect(await screen.findByText("Job created.")).toBeTruthy();
});

test("Add Job: each client shows its name, then its email on a line of its own, breaking after @ and + and before dots", async () => {
  await open({});
  const add = await screen.findByRole("button", { name: "Add Job" });
  await waitFor(() => expect((add as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(add);
  const dialog = screen.getByRole("dialog", { name: "Add a Job" });
  fireEvent.change(within(dialog).getByRole("searchbox", { name: "Search Clients" }), { target: { value: "ana" } });
  const ana = await within(dialog).findByRole("button", {
    name: "Ana Margarida Ferreira dos Santos · administration+ana@sharadox.com",
  });
  // Two lines: the name, then the email as typed (never in capitals), each its own element.
  const [name, email] = [...ana.querySelectorAll("[data-client-part]")] as HTMLElement[];
  expect(name!.dataset.clientPart).toBe("name");
  expect(name!.textContent).toBe("Ana Margarida Ferreira dos Santos");
  expect(email!.dataset.clientPart).toBe("email");
  expect(email!.textContent).toBe("administration+ana@sharadox.com");
  // It may break only at the sensible places: after "+" and "@", and before ".".
  expect(email!.innerHTML).toBe("administration+<wbr>ana@<wbr>sharadox<wbr>.com");
});

test("Add Job: no client found, a refused creation and Cancel keep the page", async () => {
  await open({
    results: {
      "party-list": (input: unknown) =>
        (input as { search?: string }).search
          ? { items: [], nextCursor: null }
          : { items: [{ id: RUI, name: "Rui Costa", email: null }], nextCursor: null },
    },
    changes: { "job-create": { reason: "scope" } },
  });
  const add = await screen.findByRole("button", { name: "Add Job" });
  await waitFor(() => expect((add as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(add);
  const dialog = screen.getByRole("dialog", { name: "Add a Job" });
  fireEvent.click(await within(dialog).findByRole("button", { name: "Rui Costa" }));
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Title" }), { target: { value: "Stool" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create and Open" }));
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  expect(push).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByRole("searchbox", { name: "Search Clients" }), { target: { value: "zzz" } });
  expect(await within(dialog).findByText("No Clients Match")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  fireEvent.click(add);
  fireEvent.click(within(dialog).getAllByRole("button", { name: "Close" })[0]!);
});

test("Add Job: a refused client list shows none, and an account that may not create sees it disabled", async () => {
  await open({
    denied: ["job:create"],
    results: {
      "party-list": () => {
        throw new Error("authorization");
      },
    },
  });
  const add = await screen.findByRole("button", { name: "Add Job" });
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect((add as HTMLButtonElement).disabled).toBe(true);
  cleanup();
  await open({
    results: {
      "party-list": () => {
        throw new Error("authorization");
      },
    },
  });
  const enabled = await screen.findByRole("button", { name: "Add Job" });
  await waitFor(() => expect((enabled as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(enabled);
  expect(await screen.findByText("No Clients Match")).toBeTruthy();
});

test("an account reading only open jobs: only the open stages to choose, each asking for its own open states", async () => {
  const asked: string[] = [];
  const list = jobResults()["job-list"] as (input: unknown) => unknown;
  await open({
    denied: ["job:read", "job:create"],
    results: {
      "job-list": (input: unknown) => {
        const { state } = input as { state: string };
        asked.push(state);
        if (!["accepted", "booked", "in-progress", "delivered"].includes(state)) throw new Error("authorization");
        return list(input);
      },
    },
  });
  expect(within(section()).getAllByText("2027-0012").length).toBeGreaterThan(0);
  const stage = screen.getByRole("combobox", { name: "Stage" });
  await waitFor(() => expect((stage as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(stage);
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
    "Open Jobs",
    "Accepted and Booked",
    "In Progress",
    "Delivered",
  ]);
  expect(asked.every((state) => ["accepted", "booked", "in-progress", "delivered"].includes(state))).toBe(true);
  // A stage it can't read, from an old address: nothing is asked, it says so.
  cleanup();
  asked.length = 0;
  await open({ denied: ["job:read"] }, "draft");
  expect(await within(section()).findByText(/couldn't be loaded|isn't available/)).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// The sort select's value is the order the jobs are in, never its own label again ("Sort By" as label and value).
test("the table's sort select shows the order it is in: by deadline, soonest first", async () => {
  vi.stubGlobal("IntersectionObserver", InSight);
  await open();
  const sort = within(section()).getByRole("combobox", { name: "Sort By" });
  expect(sort.textContent).toBe("Deadline, Ascending");
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in its fields", async () => {
  await expectTypingKept(<PageFixture />);
});
