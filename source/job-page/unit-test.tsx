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
afterEach(cleanup);

const open = (options: JobScreenOptions = {}) =>
  renderJob(<JobPage screen={createJobScreen(options)} jobId={JOB} currency="EUR" validityDays={30} />);
const region = (name: string) => screen.queryByRole("region", { name });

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

test("a manager sees every section, each filled from its operations", async () => {
  await open();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("2027-0012");
  expect(within(region("Summary")!).getByText("Ana Margarida Ferreira dos Santos")).toBeTruthy();
  expect(within(region("Items")!).getAllByRole("article")).toHaveLength(3);
  expect(within(region("Job Tasks")!).getByText("Delivery and Installation")).toBeTruthy();
  expect(within(region("Quotations")!).getByText(/Quotation Q2027-0012 · Version 2/)).toBeTruthy();
  expect(within(region("Approvals and Change Orders")!).getByText(/a matching footstool/)).toBeTruthy();
  expect(within(region("Payments")!).getAllByText(/2027-0001/).length).toBeGreaterThan(0);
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
  expect(within(summary).getByRole("heading", { level: 1 }).textContent).toContain("2027-0012");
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
  expect(within(region("Payments")!).queryByRole("button", { name: "Add Request" })).toBeNull();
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
  expect(within(region("Quotations")!).getByText(/OR Q2027-0012 · Version 2/)).toBeTruthy();
});
