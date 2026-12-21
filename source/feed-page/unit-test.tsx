// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { EMPTY_FEED_FILTER } from "@sharadox/platform-web-library/feed-filter-read";
import { FEED_SECTIONS, FeedPage } from "@sharadox/platform-web-library/feed-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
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

test("the feed page: the person's feed through the registry, by work type (never by Role), with its clients' names", async () => {
  const reads: [string, unknown][] = [];
  const record = (name: string, result: unknown) => (input: unknown) => (reads.push([name, input]), result);
  const fixture = createFixtureScreen({
    results: {
      "feed-read": record("feed-read", {
        feed: {
          now: [{ task: TASK, priority: 0, deadline: null, urgent: false, blockers: [] }],
          next: [],
          onHold: [],
          assignedToOthers: [],
        },
        names: { taskTypes: { [SEWING]: "Sewing" }, items: { "item-1": "Living room curtains" } },
      }),
      "party-read": record("party-read", { name: "Maria Fernandes" }),
    },
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FeedPage screen={fixture} filter={{ ...EMPTY_FEED_FILTER, workTypeIds: [SEWING] }} staffMemberId="staff-1" />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("heading", { name: "Sewing" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Maria Fernandes" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "LPD-2027-0012" }).getAttribute("href")).toBe("/en/job/job-1");
  expect(reads).toEqual([
    ["feed-read", { filter: { taskTypeIds: [SEWING] }, locale: "en" }],
    ["party-read", { partyId: "client-1" }],
  ]);
  expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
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
