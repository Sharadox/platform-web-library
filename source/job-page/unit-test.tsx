// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JOB_SECTIONS, JobPage } from "@sharadox/platform-web-library/job-page";
import { answerOf } from "../test-fixture/operation-answer";
import { renderJob } from "../test-fixture/job-render";
import { redactPrices } from "@sharadox/platform-web-library/price-redact";
import { createJobScreen, ITEMS, JOB, JOB_DETAIL, jobResults } from "../test-fixture/job-fixture";
import type { JobScreenOptions } from "../test-fixture/job-fixture";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push() {} }) }));
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", window.location.pathname);
});

const open = (options: JobScreenOptions = {}) =>
  renderJob(<JobPage screen={createJobScreen(options)} jobId={JOB} currency="EUR" validityDays={30} />);
/** A section, in whichever tab it is (the tabs keep every panel drawn, the others hidden). */
/** The page's section of that name (the outer one: Money's Payments holds its own Payments sub-section). */
const region = (name: string) => screen.queryAllByRole("region", { name, hidden: true })[0] ?? null;
const tabNames = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const panelOf = (name: string) => region(name)!.closest('[role="tabpanel"]')!;

test("declares its sections with the way each needs", () => {
  expect(
    JOB_SECTIONS.map((section) => [
      section.key,
      section.requires ? `${section.requires.action}:${section.requires.way}` : "",
    ]),
  ).toEqual([
    ["summary", ""],
    ["items", ""],
    ["job-tasks", ""],
    ["quotations", "quotation:read"],
    ["approvals", "approval:read"],
    ["payments", "payment-request:read"],
    ["invoices", "invoice:read"],
    ["visits", "appointment:read"],
    ["referral", "referral:read"],
    ["time", "time-entry:read"],
  ]);
});

test("a manager's job: its number and title the page's one heading, its state beside it; six tabs, Overview open", async () => {
  await open();
  const headings = screen.getAllByRole("heading", { level: 1 });
  expect(headings).toHaveLength(1);
  expect(headings[0]!.textContent).toContain("1012");
  expect(headings[0]!.textContent).toContain("Chesterfield sofa");
  expect(screen.getAllByText("In Progress").length).toBeGreaterThan(0);
  expect(tabNames()).toEqual(["Overview", "Tasks", "Materials", "Money", "Notes", "History"]);
  expect(screen.getByRole("tab", { name: "Overview" }).getAttribute("aria-selected")).toBe("true");
  expect(panelOf("Summary").hasAttribute("hidden")).toBe(false);
  expect(panelOf("Quotations").hasAttribute("hidden")).toBe(true);
  // Overview: the summary, the items and the visits; Money: everything about money; History: what happened.
  expect(panelOf("Items")).toBe(panelOf("Summary"));
  expect(panelOf("Visits")).toBe(panelOf("Summary"));
  for (const name of ["Approvals and Change Orders", "Payments", "Invoices", "Referral"])
    expect(panelOf(name)).toBe(panelOf("Quotations"));
  expect(panelOf("Time")).toBe(panelOf("What Happened"));
});

test("choosing a tab shows its sections, and the address keeps it", async () => {
  await open();
  fireEvent.click(screen.getByRole("tab", { name: "Money" }));
  expect(panelOf("Quotations").hasAttribute("hidden")).toBe(false);
  expect(panelOf("Summary").hasAttribute("hidden")).toBe(true);
  expect(window.location.hash).toBe("#money");
});

test("More's Add Note and Change Address open their own dialogs, right where the person is", async () => {
  const jobScreen = createJobScreen();
  await renderJob(<JobPage screen={jobScreen} jobId={JOB} currency="EUR" validityDays={30} />);
  fireEvent.click(screen.getByRole("button", { name: "More Actions" }));
  await act(async () => fireEvent.click(screen.getByRole("menuitem", { name: "Add Note" })));
  const note = screen.getByRole("dialog", { name: "Add Note" });
  expect(screen.getByRole("tab", { name: "Overview" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.change(within(note).getByLabelText("Note"), { target: { value: "  Client prefers mornings.  " } });
  await act(async () => fireEvent.click(within(note).getByRole("button", { name: "Save" })));
  expect(jobScreen.performed).toContainEqual({
    name: "job-note-add",
    input: { jobId: JOB, text: "Client prefers mornings." },
  });
  fireEvent.click(screen.getByRole("button", { name: "More Actions" }));
  await act(async () => fireEvent.click(screen.getByRole("menuitem", { name: "Change Address" })));
  const address = screen.getByRole("dialog", { name: "Change Address" });
  expect(within(address).getByText("Rua das Amendoeiras, 14, 8135-107 Almancil")).toBeTruthy();
});

test("the main action follows the job's state, the rest under More", async () => {
  await open();
  // In progress: the work is in its tasks.
  expect(screen.getByRole("link", { name: "Open Tasks" }).getAttribute("href")).toBe("#tasks");
  fireEvent.click(screen.getByRole("button", { name: "More Actions" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    "Add Note",
    "Change Address",
    "Open History",
  ]);
  await act(async () => {
    fireEvent.click(screen.getByRole("menuitem", { name: "Open History" }));
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
  expect(screen.getByRole("tab", { name: "History" }).getAttribute("aria-selected")).toBe("true");
  cleanup();
  window.history.replaceState(null, "", window.location.pathname);
  await open({ results: { "job-read": { ...JOB_DETAIL, state: "quoted" } } });
  expect(screen.getByRole("link", { name: "Open Quotations" }).getAttribute("href")).toBe("#money");
  cleanup();
  await open({ results: { "job-read": { ...JOB_DETAIL, state: "delivered" } } });
  expect(screen.getByRole("link", { name: "Request Payment" }).getAttribute("href")).toBe("#money");
  cleanup();
  await open({ results: { "job-read": { ...JOB_DETAIL, state: "closed" } } });
  expect(screen.queryByRole("link", { name: /Open Tasks|Open Quotations|Request Payment/ })).toBeNull();
});

test("Materials: what each task needs, named by its task, whether it arrived and where it is", async () => {
  await open();
  const materials = region("Materials Needed")!;
  expect(within(materials).getByText("Velvet, Emerald")).toBeTruthy();
  expect(within(materials).getByText("Upholstery Thread, Green")).toBeTruthy();
  expect(within(materials).getByText(/Upholstery/, { selector: "h3" })).toBeTruthy();
  cleanup();
  await open({ results: { "task-material-list": { items: [], nextCursor: null } } });
  expect(within(region("Materials Needed")!).getByText("No Materials Yet")).toBeTruthy();
});

test("History: what happened to the job, newest first, on the company's clock", async () => {
  await renderJob(
    <JobPage screen={createJobScreen()} jobId={JOB} currency="EUR" validityDays={30} timeZone="Europe/Lisbon" />,
  );
  const history = region("What Happened")!;
  const entries = within(history).getAllByRole("listitem", { hidden: true });
  expect(entries.map((entry) => entry.textContent)).toEqual([
    expect.stringContaining("Task Started"),
    expect.stringContaining("Quotation Accepted"),
    expect.stringContaining("Quotation Sent"),
    expect.stringContaining("Job Created"),
  ]);
  expect(entries[0]!.textContent).toContain("14:30");
  cleanup();
  await open({ results: { "job-history-read": [] } });
  expect(within(region("What Happened")!).getByText("Nothing Yet")).toBeTruthy();
});

test("a manager sees every section, each filled from its operations", async () => {
  await open();
  // The client is in the header; the summary no longer repeats it.
  expect(screen.getAllByText("Ana Margarida Ferreira dos Santos").length).toBeGreaterThan(0);
  expect(within(region("Summary")!).queryByText("Ana Margarida Ferreira dos Santos")).toBeNull();
  expect(within(region("Items")!).getAllByRole("article")).toHaveLength(3);
  expect(within(region("Job Tasks")!).getByText("Delivery and Installation")).toBeTruthy();
  expect(within(region("Quotations")!).getByText(/Quotation 2027\/12 · Version 2/)).toBeTruthy();
  expect(within(region("Approvals and Change Orders")!).getByText(/a matching footstool/)).toBeTruthy();
  expect(within(region("Payments")!).getAllByText(/2027\/1/).length).toBeGreaterThan(0);
  expect(within(region("Invoices")!).getAllByText(/FR 2027\/1/).length).toBeGreaterThan(0);
  expect(within(region("Visits")!).getByText("Measuring")).toBeTruthy();
  expect(within(region("Visits")!).getByText("Waiting for a Choice")).toBeTruthy();
  expect(within(region("Referral")!).getByText("RUI2027")).toBeTruthy();
  expect(within(region("Time")!).getAllByText("Graça Magalhães").length).toBeGreaterThan(0);
});

test("a manufacturer sees the job, its items and tasks and nothing of money; missing names fall back", async () => {
  await open({
    denied: [
      "quotation:read",
      "approval:read",
      "payment-request:read",
      "invoice:read",
      "appointment:read",
      "referral:read",
      "time-entry:read",
      "price:read",
      "report:read",
      "job:write",
    ],
    results: {
      "item-list": redactPrices({ items: ITEMS, nextCursor: null }),
      "job-total-read": () => {
        throw new Error("authorization");
      },
      "feed-read": () => {
        throw new Error("caller-missing");
      },
    },
  });
  expect(region("Items")).toBeTruthy();
  // Nothing of money and no history: their tabs aren't there.
  expect(tabNames()).toEqual(["Overview", "Tasks", "Materials", "Notes"]);
  fireEvent.click(screen.getByRole("button", { name: "More Actions" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Add Note"]);
  for (const name of [
    "Quotations",
    "Approvals and Change Orders",
    "Payments",
    "Invoices",
    "Visits",
    "Referral",
    "Time",
  ])
    expect(region(name)).toBeNull();
  expect(within(region("Items")!).queryByText(/€/)).toBeNull();
  expect(within(region("Job Tasks")!).getAllByText("Task").length).toBeGreaterThan(0);
});

test("a manufacturer who can't read the client still sees the job's Summary, the client left out", async () => {
  await open({
    denied: ["client:read", "price:read"],
    results: {
      "party-read": () => {
        throw new Error("authorization");
      },
    },
  });
  const summary = region("Summary")!;
  expect(within(summary).queryByText("This job doesn't exist, or your account can't see it.")).toBeNull();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("1012");
  expect(within(summary).queryByText("Ana Margarida Ferreira dos Santos")).toBeNull();
  expect(within(summary).queryByRole("button", { name: "Change Address" })).toBeNull();
});

test("a worker's job page never asks what the work role can't read", async () => {
  const jobScreen = createJobScreen({
    denied: [
      "quotation:read",
      "approval:read",
      "payment-request:read",
      "invoice:read",
      "appointment:read",
      "referral:read",
      "configuration:read",
      "time-entry:read",
    ],
  });
  await renderJob(<JobPage screen={jobScreen} jobId={JOB} currency="EUR" validityDays={30} />);
  expect(region("Items")).toBeTruthy();
  const refused = [
    "configuration-read",
    "job-referral-read",
    "quotation-list",
    "approval-list",
    "approval-read",
    "change-order-read",
    "job-payment-request-list",
    "payment-list",
    "job-invoice-list",
    "job-appointment-list",
    "time-entry-list",
  ];
  expect(jobScreen.reads.filter((name) => refused.includes(name))).toEqual([]);
  expect(jobScreen.reads).toContain("item-list");
});

test("may read quotations but not the configuration: the quotations show, the item types aren't asked", async () => {
  const jobScreen = createJobScreen({ denied: ["configuration:read"] });
  await renderJob(<JobPage screen={jobScreen} jobId={JOB} currency="EUR" validityDays={30} />);
  expect(region("Quotations")).toBeTruthy();
  expect(jobScreen.reads).not.toContain("configuration-read");
});

test("an id that isn't a job says so", async () => {
  await open({
    results: {
      "job-read": () => {
        throw new Error("job-missing");
      },
    },
  });
  expect(within(region("Summary")!).getByText("This job doesn't exist, or your account can't see it.")).toBeTruthy();
  // The heading names no job, and offers nothing to do.
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Job");
  expect(screen.queryByRole("link", { name: /Open Tasks/ })).toBeNull();
});

test("reads the job's own lists (its payment requests, invoices, visits and referral), never the client's", async () => {
  const reads: [string, unknown][] = [];
  const screenOf = createJobScreen();
  const read = screenOf.read;
  screenOf.read = (name, input) => (reads.push([name, input]), read(name, input));
  await renderJob(<JobPage screen={screenOf} jobId={JOB} currency="EUR" validityDays={30} />);
  for (const name of ["job-payment-request-list", "job-invoice-list", "job-appointment-list", "job-referral-read"])
    expect(reads).toContainEqual([name, { jobId: JOB }]);
  expect(reads.map(([name]) => name)).not.toContain("payment-request-list");
  expect(reads.map(([name]) => name)).not.toContain("invoice-list");
  // The client's payments, only those paying this job's requests.
  expect(within(region("Payments")!).getAllByText(/MB WAY/).length).toBeGreaterThan(0);
});

test("a job no code brought offers Set Code in its Referral section, to a manager, before acceptance", async () => {
  await open({ results: { "job-referral-read": null, "job-read": { ...JOB_DETAIL, state: "quoted" } } });
  fireEvent.click(screen.getByRole("tab", { name: "Money" }));
  expect(within(region("Referral")!).getByRole("button", { name: "Set Code" })).toBeTruthy();
});

test("a job no referral code brought says so, and shows no commission", async () => {
  await open({
    results: {
      "job-referral-read": null,
      "job-appointment-list": answerOf("job-appointment-list", { items: [], nextCursor: null }),
    },
  });
  expect(within(region("Referral")!).getByText("No Referral")).toBeTruthy();
  expect(within(region("Referral")!).queryByText(/Commission ·/)).toBeNull();
  expect(within(region("Visits")!).getByText("No Visits Yet")).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// The fixture is served to the browser too, so it can't check itself against the registry: this test does.
test("the job fixture's payments, invoices and visits are what their operations answer", () => {
  const results = jobResults();
  for (const name of ["job-payment-request-list", "job-invoice-list", "job-appointment-list"]) {
    expect(answerOf(name, results[name])).toBe(results[name]);
  }
});

test("Payments offers Add Request to an account that may request a payment, due on the first open day", async () => {
  const today = new Date().toISOString().slice(0, 10);
  const after = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const jobScreen = createJobScreen({ changes: { "job-payment-request-create": null } });
  await renderJob(
    <JobPage
      screen={jobScreen}
      jobId={JOB}
      currency="EUR"
      validityDays={30}
      timeZone="UTC"
      closures={[{ from: today, to: today }]}
    />,
  );
  fireEvent.click(screen.getByRole("tab", { name: "Money" }));
  fireEvent.click(within(region("Payments")!).getByRole("button", { name: "Add Request" }));
  // Today is closed: due by default the day after.
  expect(region("Payments")!.querySelector<HTMLInputElement>('input[name="dueDate"]')!.value).toBe(after);
  const amount = within(region("Payments")!).getByRole("textbox", { name: "Amount" });
  fireEvent.change(amount, { target: { value: "25" } });
  fireEvent.blur(amount);
  await act(async () => fireEvent.submit(amount.closest("form")!));
  expect(jobScreen.performed.at(-1)).toEqual({
    name: "job-payment-request-create",
    input: { jobId: JOB, amount: { amount: 2_500, currency: "EUR" }, dueDate: after },
  });
  cleanup();
  await open({ denied: ["payment-request:create"] });
  expect(within(region("Payments")!).queryByRole("button", { name: "Add Request", hidden: true })).toBeNull();
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await open();
  refresh.mockClear();
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("the quotations' numbers carry their code when the screen's numbering style says so", async () => {
  await renderJob(
    <JobPage screen={{ ...createJobScreen(), numberingStyle: "code" }} jobId={JOB} currency="EUR" validityDays={30} />,
  );
  expect(within(region("Quotations")!).getByText(/OR 2027\/12 · Version 2/)).toBeTruthy();
});

test("an account without money ways: a quoted job offers no action, and one that may not note sees no More", async () => {
  await open({
    denied: [
      "quotation:read",
      "approval:read",
      "payment-request:read",
      "invoice:read",
      "referral:read",
      "report:read",
      "time-entry:read",
      "job:write",
      "assigned-task:write",
    ],
    results: { "job-read": { ...JOB_DETAIL, state: "quoted" } },
  });
  expect(screen.queryByRole("link", { name: "Open Quotations" })).toBeNull();
  expect(screen.queryByRole("button", { name: "More Actions" })).toBeNull();
});

test("History says who did each thing, or that the platform did it by itself", async () => {
  await open({
    results: {
      "job-history-read": [
        {
          event: "task-started",
          subjectId: JOB,
          at: new Date("2027-01-03T10:00:00Z"),
          by: "a1",
          byName: "Nilson Tavares",
        },
        { event: "job-created", subjectId: JOB, at: new Date("2027-01-02T10:00:00Z"), by: null, byName: null },
      ],
    },
  });
  const history = region("What Happened")!;
  expect(within(history).getByText("By Nilson Tavares")).toBeTruthy();
  expect(within(history).getByText("Automatically")).toBeTruthy();
});

test("an event this version doesn't name shows as it is called; a material of a task not listed is named Task", async () => {
  await open({
    results: {
      "job-history-read": [
        { event: "job-renamed", subjectId: JOB, at: new Date("2027-01-02T10:00:00Z"), by: null, byName: null },
      ],
      "task-list": () => {
        throw new Error("authorization");
      },
    },
  });
  expect(within(region("What Happened")!).getByText("job-renamed")).toBeTruthy();
  const materials = region("Materials Needed")!;
  expect(within(materials).getAllByText("Task", { selector: "h3" })).toHaveLength(2);
});
