// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { JOB_LIST_SECTIONS, JobListPage } from "@sharadox/platform-web-library/job-list-page";
import { ANA, createJobScreen, HOTEL, jobResults, JOBS, RUI } from "../test-fixture/job-fixture";
import type { JobScreenOptions } from "../test-fixture/job-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const push = vi.fn();
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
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

const open = async (options: JobScreenOptions = {}) => {
  const jobScreen = createJobScreen(options);
  await act(async () => {
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <JobListPage screen={jobScreen} />
      </ToastProvider>,
    );
  });
  return jobScreen;
};
const section = (name: string) => screen.getByRole("region", { name });

test("declares its sections for the side menu, in both languages", () => {
  expect(JOB_LIST_SECTIONS.map((one) => one.key)).toEqual([
    "draft",
    "quoted",
    "accepted-booked",
    "in-progress",
    "delivered",
    "closed",
    "canceled",
  ]);
  expect(JOB_LIST_SECTIONS[2]!.label).toEqual({ en: "Accepted and Booked", pt: "Aceites e Marcados" });
  expect(JOB_LIST_SECTIONS.filter((one) => one.requires).map((one) => one.key)).toEqual([
    "draft",
    "quoted",
    "closed",
    "canceled",
  ]);
});

test("lists each stage's jobs with their clients, each leading to its page; several states show each one's", async () => {
  vi.stubGlobal("IntersectionObserver", InSight);
  await open();
  const drafts = section("Drafts");
  expect(await within(drafts).findAllByText("Ana Margarida Ferreira dos Santos")).not.toHaveLength(0);
  const link = within(drafts).getAllByRole("link", { name: "2027-0015" })[0]!;
  expect(link.getAttribute("href")).toBe("/en/job/01940000-0000-7000-8000-00000000b015");
  const accepted = section("Accepted and Booked");
  await within(accepted).findAllByText("2027-0011");
  expect(within(accepted).getAllByText("2027-0013").length).toBeGreaterThan(0);
  expect(within(accepted).getAllByText("Booked").length).toBeGreaterThan(0);
  expect(within(section("Canceled")).getAllByText("Hotel Quinta do Lago Terraces").length).toBeGreaterThan(0);
});

test("searches by number or title, and by the clients the words name; refused client searches still search", async () => {
  await open();
  await within(section("Drafts")).findAllByText("2027-0015");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "Hotel" } });
  await waitFor(() => expect(within(section("Drafts")).getAllByText("No Jobs Match").length).toBeGreaterThan(0));
  expect(within(section("Quoted")).getAllByText("2027-0014").length).toBeGreaterThan(0);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "curtains" } });
  expect((await within(section("Drafts")).findAllByText("2027-0015")).length).toBeGreaterThan(0);
  expect(within(section("Drafts")).queryAllByText("2027-0016")).toHaveLength(0);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "" } });
  await waitFor(() => expect(within(section("Drafts")).getAllByText("2027-0016").length).toBeGreaterThan(0));
});

test("a search that finds a full page says only the first are shown, and refused reads show nothing", async () => {
  await open({
    results: {
      "party-list": () => {
        throw new Error("authorization");
      },
      "job-list": (input: unknown) => {
        const { state, search } = input as { state?: string; search?: string };
        if (search && state === "closed") throw new Error("authorization");
        return { items: state === "draft" ? JOBS.draft : [], nextCursor: search && state === "draft" ? "more" : null };
      },
    },
  });
  await within(section("Drafts")).findAllByText("2027-0015");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search Jobs" }), { target: { value: "2027" } });
  expect(await within(section("Drafts")).findByText(/Showing the first 100/)).toBeTruthy();
  await waitFor(() => expect(within(section("Closed")).getAllByText("No Jobs Match").length).toBeGreaterThan(0));
});

test("the chips keep only jobs with a deadline, or with a priority", async () => {
  await open();
  await within(section("Drafts")).findAllByText("2027-0015");
  fireEvent.click(screen.getByRole("button", { name: "With a Deadline" }));
  await waitFor(() => expect(within(section("Drafts")).queryAllByText("2027-0015")).toHaveLength(0));
  expect(within(section("Drafts")).getAllByText("2027-0016").length).toBeGreaterThan(0);
  expect(within(section("Delivered")).getAllByText("No Jobs Match").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "With a Deadline" }));
  fireEvent.click(screen.getByRole("button", { name: "With a Priority" }));
  await waitFor(() => expect(within(section("Drafts")).getAllByText("No Jobs Match").length).toBeGreaterThan(0));
  expect(within(section("Quoted")).getAllByText("2027-0014").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "With a Priority" }));
  const drafts = section("Drafts");
  await within(drafts).findAllByText("2027-0016");
  for (const column of ["Deadline", "Priority"])
    for (let times = 0; times < 2; times++)
      fireEvent.click(within(drafts).getAllByRole("button", { name: column })[0]!);
  const rows = within(drafts).getAllByRole("row").slice(1);
  expect(rows[0]!.textContent).toContain("2027-0015");
});

test("pages on to the next jobs and names their clients; a section that can't be read says so", async () => {
  vi.stubGlobal("IntersectionObserver", InSight);
  const first = JOBS.draft!.slice(0, 1).map((job) => ({ ...job, clientPartyId: ANA }));
  const next = [{ ...JOBS.draft![1]!, clientPartyId: RUI }];
  await open({
    results: {
      "job-list": (input: unknown) => {
        const { state, cursor } = input as { state?: string; cursor?: string };
        if (state === "closed") throw new Error("authorization");
        if (state !== "draft") return { items: [], nextCursor: null };
        return cursor ? { items: next, nextCursor: null } : { items: first, nextCursor: "page-2" };
      },
    },
  });
  const drafts = section("Drafts");
  expect((await within(drafts).findAllByText("Rui Costa")).length).toBeGreaterThan(0);
  expect(within(drafts).getAllByText("2027-0016").length).toBeGreaterThan(0);
  expect(await within(section("Closed")).findByText(/couldn't be loaded/)).toBeTruthy();
  expect(within(section("Quoted")).getAllByText("No Jobs Here").length).toBeGreaterThan(0);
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

test("an account reading only open jobs sees their sections, each asking for its own open states", async () => {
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
  for (const name of ["Drafts", "Quoted", "Closed", "Canceled"])
    expect(screen.queryByRole("region", { name })).toBeNull();
  expect(within(section("In Progress")).getAllByText("2027-0012").length).toBeGreaterThan(0);
  // Booked is read once Accepted runs out, when the section pages on.
  expect(new Set(asked)).toEqual(new Set(["accepted", "in-progress", "delivered"]));
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// The sort select's value is the order the jobs are in, never its own label again ("Sort By" as label and value).
test("each section's sort select shows the order it is in: by deadline, soonest first", async () => {
  vi.stubGlobal("IntersectionObserver", InSight);
  await open();
  const sort = within(section("Drafts")).getByRole("combobox", { name: "Sort By" });
  expect(sort.textContent).toBe("Deadline, Ascending");
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in its fields", async () => {
  await expectTypingKept(<PageFixture />);
});
