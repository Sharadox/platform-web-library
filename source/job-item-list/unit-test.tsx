// @vitest-environment happy-dom
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { JobItemList } from "@sharadox/platform-web-library/job-item-list";
import { renderJob } from "../test-fixture/job-render";
import { ITEMS, JOB, SOFA, TASK_TYPE_NAMES, TASKS, TOTALS, WORDS } from "../test-fixture/job-fixture";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";

afterEach(cleanup);
const open = (
  items = ITEMS as unknown as Item[],
  totals: JobTotals | null = TOTALS as unknown as JobTotals,
  names = TASK_TYPE_NAMES,
) =>
  renderJob(
    <JobItemList
      locale="en"
      jobId={JOB}
      items={Promise.resolve(items)}
      tasks={Promise.resolve(TASKS as unknown as TaskSummary[])}
      totals={Promise.resolve(totals)}
      taskTypes={Promise.resolve(names)}
      words={WORDS}
    />,
  );

test("each item leads to its page, with its type, quantity, state, tasks in order and price", async () => {
  await open();
  const link = screen.getByRole("link", { name: /Three-seat Chesterfield sofa/ });
  expect(link.getAttribute("href")).toBe(`/en/job/${JOB}/item/${SOFA}`);
  const sofa = link.closest("article")!;
  expect(within(sofa).getByText("Sofa")).toBeTruthy();
  expect(within(sofa).getByText("1 pcs")).toBeTruthy();
  expect(within(sofa).getByText("In Progress")).toBeTruthy();
  expect(within(sofa).getByText("Unit Price €1,450.00")).toBeTruthy();
  expect(within(sofa).getByText("Price €1,308.62")).toBeTruthy();
  const tasks = within(within(sofa).getByRole("list", { name: "Tasks" })).getAllByRole("listitem");
  expect(tasks.map((task) => task.textContent)).toEqual([
    "CarpentryFinished",
    "CuttingFinishedWaits For: Carpentry",
    "SewingStartedWaits For: Cutting",
    "UpholsteryBlockedWaits For: Sewing",
  ]);
});

test("hidden prices draw nothing, an unknown task type is a Task, and an item without tasks says so", async () => {
  const bare = { ...ITEMS[0]!, id: "bare", unitPrice: null, itemType: "stool" } as unknown as Item;
  const canceled = { ...ITEMS[1]!, id: "gone", canceled: true } as unknown as Item;
  await open([bare, canceled, { ...ITEMS[1]!, unitPrice: null } as unknown as Item], null, {});
  expect(screen.queryByText(/€/)).toBeNull();
  expect(screen.getByText("stool")).toBeTruthy();
  expect(screen.getByText("No tasks yet.")).toBeTruthy();
  expect(screen.getAllByText("Task").length).toBeGreaterThan(0);
  expect(screen.getAllByRole("article")).toHaveLength(2);
});

test("a job without items says how they come", async () => {
  await open([]);
  expect(screen.getByRole("heading", { name: "No Items Yet" })).toBeTruthy();
});
