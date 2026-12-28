// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { promisesIn, settlePage } from "../test-fixture/page-settle";
import { strictScreen } from "../test-fixture/strict-screen";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { WorkPage } from "@sharadox/platform-web-library/work-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_APPROVALS, WORK_JOBS, WORK_QUOTATIONS, WORK_REQUESTS } from "../test-fixture/work-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }) }));

afterEach(cleanup);

const page = <Item,>(items: readonly Item[]) => ({ items, nextCursor: null });

const draw = async (results: Record<string, unknown>) => {
  await act(async () => render(<WorkPage screen={createFixtureScreen({ results })} />));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
};

test("To Do, Active Jobs, Past Jobs and Quotations, each from the client's own reads", async () => {
  const asked: unknown[] = [];
  await draw({
    "job-list": (input: unknown) => {
      expect(input).toEqual({ limit: 100 });
      return page(WORK_JOBS);
    },
    "quotation-list": page(WORK_QUOTATIONS),
    "payment-request-list": page(WORK_REQUESTS),
    "approval-list": (input: unknown) => {
      asked.push(input);
      return page((input as { jobId: string }).jobId === WORK_JOBS[0]!.id ? WORK_APPROVALS : []);
    },
  });
  for (const name of ["To Do", "Active Jobs", "Past Jobs", "Quotations"])
    expect(screen.getByRole("region", { name })).toBeTruthy();
  const toDo = screen.getByRole("list", { name: "To Do" });
  expect(toDo.textContent).toContain("Linen Fabric");
  expect(toDo.textContent).toContain("Waiting for Your Answer");
  expect(screen.getByRole("list", { name: "Active Jobs" }).querySelectorAll(":scope > li")).toHaveLength(2);
  expect(asked).toEqual(
    WORK_JOBS.filter((job) => ["accepted", "booked", "in-progress", "delivered"].includes(job.state)).map((job) => ({
      jobId: job.id,
      state: "sent",
    })),
  );
});

test("an account with nothing yet sees what will bring something there", async () => {
  await draw({
    "job-list": page([]),
    "quotation-list": page([]),
    "payment-request-list": page([]),
    "approval-list": () => Promise.reject(Object.assign(new Error("scope"), { reason: "scope" })),
  });
  expect(screen.getByText("Nothing to Do")).toBeTruthy();
  expect(screen.getByText("No Work Yet")).toBeTruthy();
  expect(screen.getByText(/link your account/)).toBeTruthy();
  expect(screen.getByText("No Quotations Yet")).toBeTruthy();
});

test("approvals refused for one job leave the rest of To Do", async () => {
  await draw({
    "job-list": page(WORK_JOBS),
    "quotation-list": page([]),
    "payment-request-list": page(WORK_REQUESTS),
    "approval-list": () => Promise.reject(Object.assign(new Error("scope"), { reason: "scope" })),
  });
  expect(screen.getByRole("list", { name: "To Do" }).textContent).toContain("Payment");
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("a visit with times offered waits in To Do for the client to choose", async () => {
  const asked: unknown[] = [];
  await draw({
    "job-list": page(WORK_JOBS),
    "quotation-list": page([]),
    "payment-request-list": page([]),
    "approval-list": page([]),
    "appointment-client-list": (input: unknown) => {
      asked.push(input);
      return page([
        {
          taskId: "task",
          jobId: WORK_JOBS[0]!.id,
          appointment: {
            id: "visit",
            state: "tentative",
            slots: [
              {
                id: "slot",
                startsAt: new Date("2027-01-12T09:00:00Z"),
                endsAt: new Date("2027-01-12T11:00:00Z"),
                chosen: false,
              },
            ],
          },
        },
      ]);
    },
  });
  expect(asked).toEqual([{}]);
  const toDo = screen.getByRole("list", { name: "To Do" });
  expect(toDo.textContent).toContain("Choose a Visit Time");
  expect(screen.getByRole("link", { name: /Choose/ }).getAttribute("href")).toBe("/en/appointment/visit");
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("the screen's numbering style reaches every number: codes when it says so", async () => {
  await act(async () =>
    render(
      <WorkPage
        screen={{
          ...createFixtureScreen({
            results: {
              "job-list": page(WORK_JOBS),
              "quotation-list": page(WORK_QUOTATIONS),
              "payment-request-list": page(WORK_REQUESTS),
              "approval-list": page([]),
            },
          }),
          numberingStyle: "code",
        }}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  const quotations = screen.getByRole("region", { name: "Quotations" }).textContent!;
  expect(quotations).toContain(`OR ${WORK_QUOTATIONS[0]!.number}`);
  expect(screen.getByRole("list", { name: "To Do" }).textContent).toMatch(/PP \d/);
});

/** A client's screen as the registry sees it: only their own work and referrals. */
const clientScreen = (results: Record<string, unknown>) =>
  strictScreen({
    ...createFixtureScreen({ results }),
    may: async (action) => ["own-work", "own-referral"].includes(action),
  });

const OWN_WORK = {
  "job-list": page(WORK_JOBS),
  "quotation-list": page(WORK_QUOTATIONS),
  "payment-request-list": page(WORK_REQUESTS),
  "approval-list": page(WORK_APPROVALS),
  "appointment-client-list": page([]),
};

// A refused read is sent to the browser as an error and logged on the server on every visit.
test("a client's Work asks nothing it is refused, and sends no refused promise", async () => {
  const drawn = clientScreen(OWN_WORK);
  await act(async () => render(<WorkPage screen={drawn} />));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(drawn.refusals).toEqual([]);
  const sent = clientScreen(OWN_WORK);
  const outcomes = await Promise.allSettled(promisesIn(<WorkPage screen={sent} />));
  const rejected = outcomes.flatMap((outcome) => (outcome.status === "rejected" ? [String(outcome.reason)] : []));
  expect({ rejected, refusals: sent.refusals }).toEqual({ rejected: [], refusals: [] });
});
