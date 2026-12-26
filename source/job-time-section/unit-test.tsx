// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { JobTimeSection, writeMinutes } from "@sharadox/platform-web-library/job-time-section";
import { renderJob } from "../test-fixture/job-render";
import { TASK_TYPE_NAMES, TASKS, TIME } from "../test-fixture/job-fixture";

afterEach(cleanup);

test("minutes are written as hours and minutes", () => {
  expect(writeMinutes(210, "en")).toBe("3h 30m");
  expect(writeMinutes(120, "en")).toBe("2h");
  expect(writeMinutes(45, "pt")).toBe("45 min");
});

test("each entry's person, task, start and length, Running and Typed, sortable, and the total", async () => {
  await renderJob(
    <JobTimeSection
      locale="en"
      timeZone="Europe/Lisbon"
      entries={Promise.resolve([...TIME, { ...TIME[0]!, id: "lost", taskId: "gone" }] as never)}
      tasks={Promise.resolve(TASKS as never)}
      taskTypes={Promise.resolve(TASK_TYPE_NAMES)}
    />,
  );
  const table = screen.getByRole("table", { name: "Time Spent on This Job" });
  // In the order they started, earliest first.
  const rows = within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);
  expect(rows.some((row) => row!.includes("Luís Pires") && row!.includes("Carpentry"))).toBe(true);
  expect(rows.some((row) => row!.includes("Running"))).toBe(true);
  expect(rows.some((row) => row!.includes("Typed"))).toBe(true);
  expect(rows.filter((row) => /^\S+ \S+Task/.test(row!))).toHaveLength(1);
  for (const column of ["Started", "Time"])
    for (let times = 0; times < 2; times++) fireEvent.click(within(table).getByRole("button", { name: column }));
  expect(screen.getByText("Total Time").textContent).toContain("Total Time");
  expect(screen.getByText("11h 50m")).toBeTruthy();
});

test("no time yet says so", async () => {
  await renderJob(
    <JobTimeSection
      locale="en"
      timeZone="Europe/Lisbon"
      entries={Promise.resolve([])}
      tasks={Promise.resolve([])}
      taskTypes={Promise.resolve({})}
    />,
  );
  expect(screen.getAllByText("No Time Yet").length).toBeGreaterThan(0);
  expect(screen.queryByText("Total Time")).toBeNull();
});

// The sort select's value is the order the entries are in, never its own label again ("Sort By" as label and value).
test("the sort select shows the order the entries are in: by start, earliest first", async () => {
  await renderJob(
    <JobTimeSection
      locale="en"
      timeZone="Europe/Lisbon"
      entries={Promise.resolve(TIME as never)}
      tasks={Promise.resolve(TASKS as never)}
      taskTypes={Promise.resolve(TASK_TYPE_NAMES)}
    />,
  );
  expect(screen.getByRole("combobox", { name: "Sort By" }).textContent).toBe("Started, Ascending");
});

// The server (UTC) and the browser (anywhere) must write a start the same, or hydration fails (React's #418): on the
// company's clock, never the process's.
test.each(["UTC", "Asia/Singapore"])(
  "each start is on the company's clock, whatever the process's (%s)",
  async (zone) => {
    const before = process.env.TZ;
    process.env.TZ = zone;
    try {
      await renderJob(
        <JobTimeSection
          locale="en"
          timeZone="Europe/Lisbon"
          entries={Promise.resolve([{ ...TIME[0]!, startedAt: new Date("2027-01-04T09:30:00Z") }] as never)}
          tasks={Promise.resolve(TASKS as never)}
          taskTypes={Promise.resolve(TASK_TYPE_NAMES)}
        />,
      );
      expect(screen.getAllByText("4 Jan 2027, 09:30").length).toBeGreaterThan(0);
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  },
);
