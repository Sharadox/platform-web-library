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
      entries={Promise.resolve([...TIME, { ...TIME[0]!, id: "lost", taskId: "gone" }] as never)}
      tasks={Promise.resolve(TASKS as never)}
      taskTypes={Promise.resolve(TASK_TYPE_NAMES)}
    />,
  );
  const table = screen.getByRole("table", { name: "Time Spent on This Job" });
  const rows = within(table).getAllByRole("row").slice(1);
  expect(rows[0]!.textContent).toContain("Luís Pires");
  expect(rows[0]!.textContent).toContain("Carpentry");
  expect(rows[2]!.textContent).toContain("Running");
  expect(rows[3]!.textContent).toContain("Typed");
  expect(rows[4]!.textContent).toContain("Task");
  for (const column of ["Started", "Time"])
    for (let times = 0; times < 2; times++) fireEvent.click(within(table).getByRole("button", { name: column }));
  expect(screen.getByText("Total Time").textContent).toContain("Total Time");
  expect(screen.getByText("11h 50m")).toBeTruthy();
});

test("no time yet says so", async () => {
  await renderJob(
    <JobTimeSection
      locale="en"
      entries={Promise.resolve([])}
      tasks={Promise.resolve([])}
      taskTypes={Promise.resolve({})}
    />,
  );
  expect(screen.getAllByText("No Time Yet").length).toBeGreaterThan(0);
  expect(screen.queryByText("Total Time")).toBeNull();
});
