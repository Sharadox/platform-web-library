import { FIXTURE_FEED, FIXTURE_TASK_MATERIALS, FIXTURE_WORK_TYPE_LIST } from "../feed-data";
import { OVERDUE_REQUEST, PARTLY_PAID_REQUEST, SENT_REQUEST } from "../finance-data";
import { createJobScreen, JOB, TASK_MATERIALS, TASK_TYPE_NAMES } from "../job-fixture";
import { WORK_APPOINTMENTS, WORK_JOBS, WORK_QUOTATIONS, WORK_REQUESTS } from "../work-fixture";
import type { PlatformAreaKey } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The four people the platform is drawn for: Luis Pires Decor's Roles, and a client. */
export type FixtureRole = "manufacturer" | "manager" | "administrator" | "client";

/** The areas each one may read (what `readPlatformAreaKeys` answers for Luis Pires Decor's Roles). */
export const ROLE_AREAS: Readonly<Record<FixtureRole, readonly PlatformAreaKey[]>> = {
  manufacturer: ["home", "feed", "scan", "job", "stock"],
  manager: ["home", "feed", "scan", "job", "client", "lead", "schedule", "stock", "finance", "report", "referral"],
  administrator: [
    "home",
    "feed",
    "scan",
    "job",
    "client",
    "lead",
    "schedule",
    "stock",
    "finance",
    "report",
    "referral",
    "configuration",
  ],
  client: ["home", "work"],
};

/** The ways each one may do (Luis Pires Decor's Roles): the workshop's few, the office's every way but a few. */
const MAY: Readonly<Record<FixtureRole, (action: string, way: string) => boolean>> = {
  manufacturer: (action, way) =>
    ["assigned-task:read", "assigned-task:write", "open-job:read", "stock:read", "stock-arrival:create"].includes(
      `${action}:${way}`,
    ) || `${action}:${way}` === "stock-arrival:read",
  manager: (action) => !["staff-access", "platform-setting", "own-work", "own-referral"].includes(action),
  administrator: (action) => !["own-work", "own-referral"].includes(action),
  client: (action) => ["own-work", "own-referral"].includes(action),
};

const page = <Item>(items: readonly Item[], nextCursor: string | null = null) => ({ items, nextCursor });
/** Now, in the fixtures: Monday the 4th of January 2027, half past nine at the workshop. */
export const ROLE_NOW = new Date("2027-01-04T09:30:00Z");

/** What the homes read besides the job fixture's answers: the office's figures, today's visits, the workshop's tasks. */
export const HOME_RESULTS: Record<string, unknown | ((input: unknown) => unknown)> = {
  "lead-list": page([{ id: "lead-1" }, { id: "lead-2" }, { id: "lead-3" }]),
  "payment-request-list": (input: unknown) => {
    const { state } = input as { state?: string };
    if (state === "overdue") return page([OVERDUE_REQUEST]);
    if (state === "sent") return page([SENT_REQUEST]);
    if (state === "partly-paid") return page([PARTLY_PAID_REQUEST]);
    return page([OVERDUE_REQUEST, SENT_REQUEST, PARTLY_PAID_REQUEST]);
  },
  "stock-item-list": page([
    { id: "stock-velvet", name: "Velvet, Emerald" },
    { id: "stock-foam", name: "Foam, 40 mm" },
  ]),
  "appointment-list": page([
    {
      id: "visit-1",
      startsAt: new Date("2027-01-04T10:00:00Z"),
      endsAt: new Date("2027-01-04T11:00:00Z"),
      state: "confirmed",
    },
    {
      id: "visit-2",
      startsAt: new Date("2027-01-04T15:00:00Z"),
      endsAt: new Date("2027-01-04T16:30:00Z"),
      state: "confirmed",
    },
  ]),
  "task-visit-list": page([
    { id: "task-visit-1", appointmentId: "visit-1", title: "Measuring · Ana Margarida Ferreira dos Santos" },
    { id: "task-visit-2", appointmentId: "visit-2", title: "Delivery and Installation · Hotel Quinta do Lago" },
  ]),
  // The feed's tasks, with the job's task types named too (its page's chips).
  "feed-read": {
    ...FIXTURE_FEED,
    names: { ...FIXTURE_FEED.names, taskTypes: { ...FIXTURE_FEED.names.taskTypes, ...TASK_TYPE_NAMES } },
  },
  "work-type-list": page(FIXTURE_WORK_TYPE_LIST),
  "staff-list": page([]),
  "time-entry-running-read": null,
  "task-note-list": page([]),
};

/** What a client's home and Your Work read: their jobs, quotations, requests and visits. */
const CLIENT_RESULTS: Record<string, unknown> = {
  "job-list": page(WORK_JOBS),
  "quotation-list": page(WORK_QUOTATIONS),
  "payment-request-list": page(WORK_REQUESTS),
  "approval-list": page([]),
  "appointment-client-list": page(WORK_APPOINTMENTS),
};

/**
 * A `PlatformScreen` for one of the four people: the job fixture's answers, the homes' figures, and the ways their
 * Role allows (a client's reads are their own work's).
 *
 * @example
 * <HomePage screen={createRoleScreen("manager")} timeZone="Europe/Lisbon" now={ROLE_NOW} />
 */
export function createRoleScreen(role: FixtureRole, locale: PlatformLocale = "en", wait = 0): PlatformScreen {
  const screen = createJobScreen({
    locale,
    wait,
    results: {
      ...HOME_RESULTS,
      // The job's own materials on its page; the feed's tasks' on the workshop's home.
      "task-material-list": (input: unknown) =>
        (input as { jobId?: string }).jobId === JOB
          ? page(TASK_MATERIALS)
          : page(FIXTURE_TASK_MATERIALS.filter((material) => material.jobId === (input as { jobId?: string }).jobId)),
      ...(role === "client" ? CLIENT_RESULTS : {}),
    },
  });
  return { ...screen, may: async (action, way) => MAY[role](action, way), linkedClient: async () => role === "client" };
}
