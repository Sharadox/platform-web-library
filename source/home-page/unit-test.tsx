// @vitest-environment happy-dom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { HomePage, homeGreeting } from "@sharadox/platform-web-library/home-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { FIXTURE_FEED, FIXTURE_WORK_TYPE_LIST } from "../test-fixture/feed-data";
import { OVERDUE_REQUEST, PARTLY_PAID_REQUEST, SENT_REQUEST } from "../test-fixture/finance-data";
import { WORK_JOBS, WORK_QUOTATIONS, WORK_REQUESTS } from "../test-fixture/work-fixture";
import { JOBS } from "../test-fixture/job-fixture";
import type { FixtureResults } from "../test-fixture/screen-fixture";
import PageFixture from "./test-fixture";
import { promisesIn, settlePage } from "../test-fixture/page-settle";
import { createRoleScreen, ROLE_NOW } from "../test-fixture/role-fixture";
import { strictScreen } from "../test-fixture/strict-screen";
import type { FixtureRole } from "../test-fixture/role-fixture";

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/en/home",
  useSearchParams: () => new URLSearchParams(),
}));
afterEach(cleanup);

const page = <Item,>(items: readonly Item[], nextCursor: string | null = null) => ({ items, nextCursor });
const NOW = new Date("2027-01-04T09:30:00Z");

/** Every staff read the homes make. */
const STAFF: FixtureResults = {
  "job-list": (input: unknown) => {
    const { state } = input as { state: keyof typeof JOBS | "accepted" | "booked" | "in-progress" };
    if (state === "quoted") return page(JOBS.quoted!);
    if (state === "in-progress") return page(new Array(100).fill(JOBS.draft![0]), "more");
    return page([]);
  },
  "lead-list": page([{ id: "l1" }, { id: "l2" }, { id: "l3" }]),
  "payment-request-list": (input: unknown) => {
    const { state } = input as { state: string };
    if (state === "overdue") return page([OVERDUE_REQUEST]);
    if (state === "sent") return page([SENT_REQUEST]);
    return page([PARTLY_PAID_REQUEST]);
  },
  "stock-item-list": page([{ id: "s1" }, { id: "s2" }]),
  "appointment-list": page([
    {
      id: "a1",
      startsAt: new Date("2027-01-04T10:00:00Z"),
      endsAt: new Date("2027-01-04T11:00:00Z"),
      state: "confirmed",
    },
    {
      id: "a2",
      startsAt: new Date("2027-01-04T08:00:00Z"),
      endsAt: new Date("2027-01-04T09:00:00Z"),
      state: "confirmed",
    },
    {
      id: "a3",
      startsAt: new Date("2027-01-05T10:00:00Z"),
      endsAt: new Date("2027-01-05T11:00:00Z"),
      state: "confirmed",
    },
    {
      id: "a4",
      startsAt: new Date("2027-01-04T12:00:00Z"),
      endsAt: new Date("2027-01-04T13:00:00Z"),
      state: "canceled",
    },
  ]),
  "task-visit-list": page([
    { id: "t1", appointmentId: "a1", title: "Measuring · Ana Silva" },
    { id: "t2", appointmentId: null, title: "Delivery · Rui Costa" },
  ]),
  "feed-read": FIXTURE_FEED,
  "work-type-list": page(FIXTURE_WORK_TYPE_LIST),
  "staff-list": page([]),
  "time-entry-running-read": null,
  "party-read": { name: "Ana Silva" },
  "task-material-list": page([]),
  "task-note-list": page([]),
};

const draw = async (
  denied: string[],
  results: FixtureResults = STAFF,
  locale: "en" | "pt" = "en",
  linkedClient = false,
) => {
  await act(async () =>
    render(
      <HomePage
        screen={createFixtureScreen({ results, denied, locale, linkedClient })}
        timeZone="Europe/Lisbon"
        now={NOW}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
};

const ADMIN: string[] = [];
const MANAGER = ["staff-access:read", "own-work:read"];
const MANUFACTURER = [
  "staff-access:read",
  "own-work:read",
  "job:read",
  "lead:read",
  "appointment:read",
  "payment-request:read",
  "report:read",
];
const CLIENT = [
  ...MANUFACTURER.filter((way) => way !== "own-work:read"),
  "assigned-task:write",
  "assigned-task:read",
  "stock:read",
];

test("the greeting follows the company's clock; the day is written in the reader's language", async () => {
  expect(homeGreeting(new Date("2027-01-04T07:00:00Z"), "Europe/Lisbon")).toBe("morning");
  expect(homeGreeting(new Date("2027-01-04T13:00:00Z"), "Europe/Lisbon")).toBe("afternoon");
  expect(homeGreeting(new Date("2027-01-04T20:00:00Z"), "Europe/Lisbon")).toBe("evening");
  expect(homeGreeting(new Date("2027-01-04T02:00:00Z"), "Europe/Lisbon")).toBe("evening");
  await draw(MANAGER, STAFF, "pt");
  expect(screen.getByRole("heading", { level: 1, name: "Bom Dia" })).toBeTruthy();
  expect(screen.getByText("Segunda-feira, 4 de janeiro de 2027")).toBeTruthy();
});

test("an administrator: the business at a glance, then what needs action and the day's schedule", async () => {
  await draw(ADMIN);
  const glance = screen.getByRole("region", { name: "The Business at a Glance" });
  expect(within(glance).getByText(/numbers that matter/)).toBeTruthy();
  const tile = (name: string) => within(glance).getByRole("link", { name: new RegExp(name) });
  expect(tile("Open Jobs").textContent).toContain("100+");
  expect(tile("Open Jobs").getAttribute("href")).toBe("/en/job");
  // A tile is a card drawn as a link (its line may take two lines), never a button whose words must keep one.
  expect(tile("Open Jobs").hasAttribute("data-card")).toBe(true);
  expect(tile("Owed to the Company").textContent).toMatch(/€/);
  expect(tile("New Leads").textContent).toContain("3");
  expect(tile("Materials to Order").textContent).toContain("2");
  expect(screen.getByRole("region", { name: "Needs Your Action" })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Your Tasks Today" })).toBeNull();
  expect(screen.queryByRole("region", { name: "What to Do Next" })).toBeNull();
});

test("a manager: what needs action (leads, quotations, payments, stock) and today's schedule, no glance", async () => {
  await draw(MANAGER);
  expect(screen.queryByRole("region", { name: "The Business at a Glance" })).toBeNull();
  const action = screen.getByRole("region", { name: "Needs Your Action" });
  const row = (name: string) => within(action).getByRole("link", { name: new RegExp(name) });
  expect(row("Leads to Answer").textContent).toContain("3");
  expect(row("Leads to Answer").getAttribute("href")).toBe("/en/lead");
  expect(row("Quotations Waiting").getAttribute("href")).toBe("/en/job?stage=quoted");
  expect(row("Quotations Waiting").textContent).toContain(String(JOBS.quoted!.length));
  expect(row("Payments Overdue").textContent).toContain("1");
  expect(row("Materials to Order").getAttribute("href")).toBe("/en/stock");
  const schedule = screen.getByRole("region", { name: "Today's Schedule" });
  // Today's visits only, earliest first; a visit without its task is named as a visit.
  const visits = within(schedule).getAllByRole("listitem");
  expect(visits).toHaveLength(2);
  expect(visits[0]!.textContent).toContain("08:00–09:00");
  expect(visits[1]!.textContent).toContain("Measuring · Ana Silva");
  expect(visits[1]!.textContent).toContain("10:00–11:00");
});

test("a manufacturer: today's tasks with their buttons one tap away; nothing of the office", async () => {
  await draw(MANUFACTURER);
  const tasks = screen.getByRole("region", { name: "Your Tasks Today" });
  expect(within(tasks).getAllByRole("button", { name: /Start|Finish|Hold|Resume/ }).length).toBeGreaterThan(0);
  expect(screen.queryByRole("region", { name: "Needs Your Action" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Today's Schedule" })).toBeNull();
});

test("a client: what to do next, their jobs with their progress, and their documents", async () => {
  await draw(CLIENT, OWN_WORK, "en", true);
  expect(screen.getByRole("region", { name: "What to Do Next" })).toBeTruthy();
  expect(screen.getByRole("region", { name: "Your Jobs" }).textContent).toContain("Living Room");
  expect(screen.getByRole("region", { name: "Your Documents" })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Needs Your Action" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Your Tasks Today" })).toBeNull();
});

/** A client's own work, as their home reads it. */
const OWN_WORK: FixtureResults = {
  "job-list": page(WORK_JOBS),
  "quotation-list": page(WORK_QUOTATIONS),
  "payment-request-list": page(WORK_REQUESTS),
  "approval-list": page([]),
  "appointment-client-list": page([]),
};
const CLIENT_SECTIONS = ["What to Do Next", "Your Jobs", "Your Documents"];
const clientSections = () => CLIENT_SECTIONS.filter((name) => screen.queryByRole("region", { name }));

// Every account may read its own work (Luis Pires Decor's index Role gives it to all): staff see a client's sections
// only when their account is linked to a client Party.
test.each([
  ["an administrator", ADMIN.filter((way) => way !== "own-work:read")],
  ["a manager", MANAGER.filter((way) => way !== "own-work:read")],
  ["a manufacturer", MANUFACTURER.filter((way) => way !== "own-work:read")],
])(
  "%s not linked to a client Party sees no client sections, though they may read their own work",
  async (_, denied) => {
    await draw(denied, { ...STAFF, ...OWN_WORK, "job-list": STAFF["job-list"] });
    expect(clientSections()).toEqual([]);
  },
);

test("a workshop member linked to a client Party (their own sofa): their tasks, then their own work", async () => {
  await draw(
    MANUFACTURER.filter((way) => way !== "own-work:read"),
    { ...STAFF, ...OWN_WORK },
    "en",
    true,
  );
  expect(screen.getByRole("region", { name: "Your Tasks Today" })).toBeTruthy();
  expect(clientSections()).toEqual(CLIENT_SECTIONS);
});

test("a client not linked yet sees none of a client's sections (Your Work says how to be linked)", async () => {
  await draw(CLIENT, OWN_WORK, "en", false);
  expect(clientSections()).toEqual([]);
});

test("a figure the account can't read is left out, never an error", async () => {
  await draw(ADMIN, { ...STAFF, "lead-list": () => Promise.reject(new Error("refused")) });
  const glance = screen.getByRole("region", { name: "The Business at a Glance" });
  expect(within(glance).queryByRole("link", { name: /New Leads/ })).toBeNull();
  expect(within(glance).getByRole("link", { name: /Open Jobs/ })).toBeTruthy();
});

test("nothing owed reads zero; refused payments leave their figure out; visits without their tasks are still listed", async () => {
  await draw(ADMIN, { ...STAFF, "payment-request-list": page([]) });
  const glance = screen.getByRole("region", { name: "The Business at a Glance" });
  expect(within(glance).getByRole("link", { name: /Owed to the Company/ }).textContent).toMatch(/0[.,]00/);
  cleanup();
  await draw(ADMIN, {
    ...STAFF,
    "payment-request-list": () => Promise.reject(new Error("refused")),
    "task-visit-list": () => Promise.reject(new Error("refused")),
  });
  expect(screen.queryByRole("link", { name: /Owed to the Company/ })).toBeNull();
  expect(within(screen.getByRole("region", { name: "Today's Schedule" })).getAllByRole("listitem")).toHaveLength(2);
});

// A figure the account may not read is never asked (a refusal sent with the page is logged on every visit): the
// office staff who may read leads but not payment requests sees the leads, without what is owed.
test("a figure the account may not read is never asked, and left out", async () => {
  const office = strictScreen({
    ...createFixtureScreen({ results: STAFF }),
    may: async (action, way) => ["job:read", "lead:read", "staff-access:read"].includes(`${action}:${way}`),
  });
  await act(async () => render(<HomePage screen={office} timeZone="Europe/Lisbon" now={NOW} />));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(office.refusals).toEqual([]);
  const glance = screen.getByRole("region", { name: "The Business at a Glance" });
  expect(within(glance).queryByRole("link", { name: /Owed to the Company/ })).toBeNull();
  expect(within(glance).getByRole("link", { name: /New Leads/ })).toBeTruthy();
});

// The page is drawn on the server and its promises sent with it: one that never settles keeps the response open.
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// A home asks only what its Role may read: a refused read (even one the page refuses itself, without asking) is sent
// to the browser as an error, and logged on the server on every visit.
test.each<FixtureRole>(["client", "manufacturer", "manager", "administrator"])(
  "a %s's home asks nothing it is refused, and sends no refused promise",
  async (role) => {
    const drawn = strictScreen(createRoleScreen(role));
    await act(async () => render(<HomePage screen={drawn} timeZone="Europe/Lisbon" now={ROLE_NOW} />));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(drawn.refusals).toEqual([]);
    const sent = strictScreen(createRoleScreen(role));
    const outcomes = await Promise.allSettled(
      promisesIn(<HomePage screen={sent} timeZone="Europe/Lisbon" now={ROLE_NOW} />),
    );
    const rejected = outcomes.flatMap((outcome) =>
      outcome.status === "rejected" ? [String((outcome.reason as Error).message)] : [],
    );
    expect({ rejected, refusals: sent.refusals }).toEqual({ rejected: [], refusals: [] });
  },
);

test("a workshop home whose running timer can't be read still shows its tasks, without a timer", async () => {
  await draw(MANUFACTURER, { ...STAFF, "time-entry-running-read": () => Promise.reject(new Error("refused")) });
  const tasks = screen.getByRole("region", { name: "Your Tasks Today" });
  expect(within(tasks).getAllByRole("button", { name: /Start|Finish|Hold|Resume/ }).length).toBeGreaterThan(0);
});
