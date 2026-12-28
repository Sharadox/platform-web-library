// @vitest-environment happy-dom
import PageFixture, { WORK_JOB_LISTS } from "./test-fixture";
import { promisesIn as sentPromisesIn, settlePage } from "../test-fixture/page-settle";
import { strictScreen } from "../test-fixture/strict-screen";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { WorkJobPage } from "@sharadox/platform-web-library/work-job-page";
import { answerOf } from "../test-fixture/operation-answer";
import { createFixtureScreen } from "../test-fixture/screen-fixture";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }) }));
import {
  WORK_APPOINTMENTS,
  WORK_APPROVALS,
  WORK_INVOICES,
  WORK_ITEMS,
  WORK_JOB,
  WORK_QUOTATION,
  WORK_QUOTATIONS,
  WORK_REQUESTS,
  WORK_TASK_TYPES,
  WORK_TASKS,
} from "../test-fixture/work-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { hydrationProblems } from "../test-fixture/hydration-check";

afterEach(cleanup);

const page = <Item,>(items: readonly Item[]) => ({ items, nextCursor: null });
const refused = (reason: string) => () => Promise.reject(Object.assign(new Error(reason), { reason }));

const RESULTS = {
  "job-read": (input: unknown) => {
    expect(input).toEqual({ jobId: WORK_JOB.id });
    return WORK_JOB;
  },
  "item-list": page(WORK_ITEMS),
  "task-list": page(WORK_TASKS),
  // A client can't read the feed: the steps' names come from the task types' list.
  "feed-read": refused("action"),
  "task-type-list": page(
    Object.entries(WORK_TASK_TYPES).map(([id, name]) => ({ id, identifier: name.toLowerCase(), name })),
  ),
  "approval-list": page(WORK_APPROVALS),
  "job-payment-request-list": (input: unknown) => {
    expect(input).toEqual({ jobId: WORK_JOB.id });
    return answerOf("job-payment-request-list", page(WORK_REQUESTS.map((request) => ({ request, moment: null }))));
  },
  "job-invoice-list": (input: unknown) => {
    expect(input).toEqual({ jobId: WORK_JOB.id });
    return answerOf(
      "job-invoice-list",
      page(WORK_INVOICES.map((invoice) => ({ ...invoice, lines: [], failures: [] }))),
    );
  },
  "party-read": (input: unknown) => ({ id: (input as { partyId: string }).partyId, name: "Ana Margarida Santos" }),
  "job-appointment-list": (input: unknown) => {
    expect(input).toEqual({ jobId: WORK_JOB.id });
    return answerOf("job-appointment-list", page(WORK_APPOINTMENTS));
  },
  "file-list": (input: unknown) => {
    const { thing } = input as { thing: string };
    return {
      items:
        thing === "job"
          ? [
              {
                fileId: "f1",
                contentType: "image/jpeg",
                byteSize: 2048,
                originalName: "living-room.jpg",
                staffOnly: false,
              },
            ]
          : [],
    };
  },
  "file-read": { address: "https://bucket.invalid/f1" },
  "quotation-list": page(WORK_QUOTATIONS.slice(1)),
  "quotation-read": (input: unknown) => {
    expect(input).toEqual({ quotationId: WORK_QUOTATIONS[1]!.id });
    return WORK_QUOTATION;
  },
};

const draw = async (results: Record<string, unknown>) => {
  await act(async () =>
    render(<WorkJobPage screen={createFixtureScreen({ results })} jobId={WORK_JOB.id} signInHref="/en/sign-in" />),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
};

test("every section of the client's job, from its own reads", async () => {
  await draw(RESULTS);
  for (const name of ["Status", "Pieces", "Approvals", "Payments", "Invoices", "Visits", "Documents", "Files"])
    expect(screen.getByRole("region", { name })).toBeTruthy();
  expect(screen.getByRole("progressbar")).toBeTruthy();
  expect(screen.getByText("Strip Old Fabric")).toBeTruthy();
  expect(screen.getAllByText("Waiting for Your Approval").length).toBe(2);
  expect(screen.getByText("Terms and Conditions")).toBeTruthy();
  expect(screen.getAllByText(/2027\/4/).length).toBeGreaterThan(0);
  // This job's own lists, from what the operations really answer (`{ items, nextCursor }`): its payment requests,
  // its invoices and its visits (one to choose a time for); none says it couldn't be loaded.
  expect(screen.queryByText(/couldn.t be loaded/)).toBeNull();
  expect(screen.getByRole("region", { name: "Payments" }).textContent).toContain(WORK_REQUESTS[0]!.number);
  expect(screen.getByRole("region", { name: "Invoices" }).textContent).toContain(WORK_INVOICES[0]!.number);
  // Each invoice's client by name, in the table's Client column.
  expect(
    within(screen.getByRole("region", { name: "Invoices" })).getAllByText("Ana Margarida Santos").length,
  ).toBeGreaterThanOrEqual(WORK_INVOICES.length);
  const visits = screen.getByRole("region", { name: "Visits" });
  expect(visits.textContent).toContain("Waiting for a Choice");
  expect(visits.querySelector(`a[href="/en/appointment/${WORK_APPOINTMENTS[0]!.appointment.id}"]`)).toBeTruthy();
  // The client's files: the job's, with Add Files for their own.
  const files = screen.getByRole("region", { name: "Files" });
  expect(files.textContent).toContain("living-room.jpg");
  expect(files.querySelector("button")?.textContent).toContain("Add Files");
});

test("without the tasks or their names, the pieces alone; no quotation, no documents", async () => {
  await draw({
    ...RESULTS,
    "task-list": refused("action"),
    "task-type-list": refused("action"),
    "quotation-list": page([]),
  });
  expect(screen.getByText(WORK_ITEMS[0]!.description)).toBeTruthy();
  expect(screen.queryByText("Strip Old Fabric")).toBeNull();
  expect(screen.getByText("No Documents Yet")).toBeTruthy();
});

test("the newest quotation's terms when none is accepted, and its refusal leaves the quotations", async () => {
  await draw({ ...RESULTS, "quotation-list": page([WORK_QUOTATIONS[2]!]), "quotation-read": refused("scope") });
  expect(screen.getByText(/2026\/118/)).toBeTruthy();
  expect(screen.queryByText("Terms and Conditions")).toBeNull();
});

test("a visitor without a session is asked to sign in, and nothing else shows", async () => {
  await draw({ ...RESULTS, "job-read": refused("access") });
  expect(screen.getByRole("heading", { name: "Sign In to Continue" })).toBeTruthy();
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.queryByText("No Documents Yet")).toBeNull();
});

/** Every promise an element tree hands its components, however deep. */
function promisesIn(node: unknown, found: Promise<unknown>[] = []): Promise<unknown>[] {
  if (node instanceof Promise) found.push(node);
  else if (Array.isArray(node)) for (const child of node) promisesIn(child, found);
  else if (node && typeof node === "object" && "props" in node)
    for (const value of Object.values((node as { props: Record<string, unknown> }).props)) promisesIn(value, found);
  return found;
}

// The page is drawn on the server and its promises sent to the browser with it: one that never settles keeps the
// response open, so a signed-out visitor's page never finished loading.
test.each(["access", "scope", "job-missing"])(
  "when the job isn't the caller's (%s), every promise the page hands its sections settles",
  async (reason) => {
    const tree = WorkJobPage({
      screen: createFixtureScreen({ results: { ...RESULTS, "job-read": refused(reason) } }),
      jobId: WORK_JOB.id,
    });
    const promises = promisesIn(tree);
    expect(promises.length).toBeGreaterThan(5);
    const timeout = new Promise((resolve) => setTimeout(() => resolve("still waiting"), 500));
    const settled = await Promise.race([Promise.allSettled(promises).then(() => "settled"), timeout]);
    expect(settled).toBe("settled");
  },
);

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// The fixture is served to the browser too, so it can't check itself against the registry: this test does.
test("the fixture's payments, invoices and visits are what their operations answer", () => {
  for (const [name, answer] of Object.entries(WORK_JOB_LISTS)) expect(answerOf(name, answer)).toBe(answer);
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("the screen's numbering style reaches the documents and the payments: codes when it says so", async () => {
  await act(async () =>
    render(
      <WorkJobPage
        screen={{ ...createFixtureScreen({ results: RESULTS }), numberingStyle: "code" }}
        jobId={WORK_JOB.id}
        signInHref="/en/sign-in"
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(screen.getByRole("region", { name: "Documents" }).textContent).toContain(`OR ${WORK_QUOTATIONS[1]!.number}`);
  expect(screen.getByRole("region", { name: "Payments" }).textContent).toContain(`PP ${WORK_REQUESTS[0]!.number}`);
});

/** A client's screen as the registry sees it: only their own work and referrals. */
const clientScreen = (results: Record<string, unknown>) =>
  strictScreen({
    ...createFixtureScreen({ results }),
    may: async (action) => ["own-work", "own-referral"].includes(action),
  });

// A refused read is sent to the browser as an error and logged on the server on every visit.
test("a client's job page asks nothing it is refused, and sends no refused promise", async () => {
  const drawn = clientScreen(RESULTS);
  await act(async () => render(<WorkJobPage screen={drawn} jobId={WORK_JOB.id} signInHref="/en/sign-in" />));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(drawn.refusals).toEqual([]);
  const sent = clientScreen(RESULTS);
  const outcomes = await Promise.allSettled(
    sentPromisesIn(<WorkJobPage screen={sent} jobId={WORK_JOB.id} signInHref="/en/sign-in" />),
  );
  const rejected = outcomes.flatMap((outcome) => (outcome.status === "rejected" ? [String(outcome.reason)] : []));
  expect({ rejected, refusals: sent.refusals }).toEqual({ rejected: [], refusals: [] });
});

// The page is drawn on the server and hydrated in the browser: any difference between the two draws (a date or a
// number written otherwise, a value only one side has) is React's hydration error #418, and the browser draws it again.
test.each(["en", "pt"] as const)("the client's job page in %s hydrates as the server drew it", async (locale) => {
  const tree = WorkJobPage({
    screen: createFixtureScreen({ locale, results: RESULTS }),
    jobId: WORK_JOB.id,
    signInHref: `/${locale}/sign-in`,
    timeZone: "Europe/Lisbon",
  });
  expect(await hydrationProblems(tree)).toEqual([]);
});
