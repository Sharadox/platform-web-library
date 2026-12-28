import { expect, test } from "vitest";
import { writeVisitEntries } from "@sharadox/platform-web-library/visit-entry-write";
import { APPOINTMENTS, TASKS, TASK_TYPE_NAMES } from "../test-fixture/job-fixture";
import type { JobVisit } from "@sharadox/platform-web-library/visit-entry-write/type";

const VISITS = APPOINTMENTS as unknown as JobVisit[];

test("each visit named by its tasks' types, its state and its time on the company's clock; a choice leads to its page", () => {
  const entries = writeVisitEntries(VISITS, "en", {
    timeZone: "Europe/Lisbon",
    tasks: TASKS,
    taskTypes: TASK_TYPE_NAMES,
    chooseHref: (id) => `/en/appointment/${id}`,
  });
  expect(entries.map(({ title, state, href, action }) => ({ title, state, href, action }))).toEqual([
    { title: "Measuring", state: { text: "Done", tone: "neutral" }, href: undefined, action: undefined },
    {
      title: "Delivery and Installation",
      state: { text: "Waiting for a Choice", tone: "warning" },
      href: `/en/appointment/${VISITS[1]!.appointment.id}`,
      action: "Choose a Time",
    },
  ]);
  expect(entries[0]!.details![0]).toMatch(/10:00/);
});

test("without the tasks, each is a Visit; without a place to choose, no button", () => {
  const entries = writeVisitEntries(VISITS, "pt", { timeZone: "UTC", tasks: null, taskTypes: {} });
  expect(entries.map(({ title, href }) => [title, href])).toEqual([
    ["Visita", undefined],
    ["Visita", undefined],
  ]);
});
