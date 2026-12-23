// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobTaskList, JobTaskListFallback } from "@sharadox/platform-web-library/job-task-list";
import { renderJob } from "../test-fixture/job-render";
import { ARMCHAIR, JOB, SOFA, TASK_TYPE_NAMES, TASKS } from "../test-fixture/job-fixture";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
type Answer = { result: unknown } | { reason: string };

const open = async ({
  itemId,
  create = true,
  write = true,
  dependencies = false,
  tasks = TASKS as unknown as TaskSummary[],
  answer = { result: null } as Answer,
  names = TASK_TYPE_NAMES,
}: {
  itemId?: string;
  create?: boolean;
  write?: boolean;
  dependencies?: boolean;
  tasks?: TaskSummary[];
  answer?: Answer;
  names?: Record<string, string>;
} = {}) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(async () => answer);
  await renderJob(
    <JobTaskList
      locale="en"
      perform={perform}
      jobId={Promise.resolve(JOB)}
      {...(itemId ? { itemId } : {})}
      tasks={Promise.resolve(tasks)}
      taskTypes={Promise.resolve(names)}
      mayCreate={Promise.resolve(create)}
      mayWrite={Promise.resolve(write)}
      dependencies={dependencies}
    />,
  );
  return perform;
};

test("the job's own tasks in order, with their states and After Every Item", async () => {
  await open();
  const rows = screen.getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual([
    "MeasuringFinished",
    "Delivery and InstallationBlockedAfter Every ItemWaits For:Measuring",
  ]);
});

test("Add Task adds a task of the chosen type to the job, or to the item", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Add Task" }));
  const add = screen.getByRole("button", { name: "Add" });
  expect((add as HTMLButtonElement).disabled).toBe(true);
  // Nothing chosen yet: the select says what to choose.
  expect(screen.getByRole("combobox", { name: "Task Type" }).textContent).toContain("Choose a Task Type");
  fireEvent.click(screen.getByRole("combobox", { name: "Task Type" }));
  fireEvent.click(screen.getByRole("option", { name: "Sewing" }));
  fireEvent.click(add);
  await waitFor(() => expect(screen.queryByRole("button", { name: "Add" })).toBeNull());
  expect(perform).toHaveBeenCalledWith("task-create", { jobId: JOB, taskTypeId: TASKS[2]!.taskTypeId });
  expect(await screen.findByText("Task added.")).toBeTruthy();
  cleanup();
  const onItem = await open({ itemId: SOFA, answer: { reason: "scope" } });
  fireEvent.click(screen.getByRole("button", { name: "Add Task" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Task Type" }));
  fireEvent.click(screen.getByRole("option", { name: "Cutting" }));
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  expect(onItem).toHaveBeenCalledWith("task-create", { itemId: SOFA, taskTypeId: TASKS[1]!.taskTypeId });
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByRole("button", { name: "Add Task" })).toBeTruthy();
});

test("an item's dependencies: Remove goes at once, and a task of the job is added; refused, they come back", async () => {
  const perform = await open({ itemId: SOFA, dependencies: true });
  const sewing = screen.getAllByRole("listitem")[2]!;
  expect(within(sewing).getByText("Cutting")).toBeTruthy();
  fireEvent.click(within(sewing).getByRole("button", { name: "Remove Cutting" }));
  expect(within(sewing).queryByText("Cutting")).toBeNull();
  await waitFor(() =>
    expect(perform).toHaveBeenCalledWith("task-dependency-remove", {
      taskId: TASKS[2]!.id,
      requiredTaskId: TASKS[1]!.id,
    }),
  );
  expect(await screen.findByText("Dependency removed.")).toBeTruthy();
  const carpentry = screen.getAllByRole("listitem")[0]!;
  expect(within(carpentry).getByText("Waits for nothing.")).toBeTruthy();
  fireEvent.click(within(carpentry).getByRole("combobox", { name: "Add a Task It Waits For" }));
  fireEvent.click(screen.getByRole("option", { name: "Measuring · the job" }));
  fireEvent.click(within(carpentry).getByRole("button", { name: "Add" }));
  expect(within(carpentry).getByText("Measuring · the job")).toBeTruthy();
  expect(perform).toHaveBeenLastCalledWith("task-dependency-add", {
    taskId: TASKS[0]!.id,
    requiredTaskId: TASKS[8]!.id,
  });
  cleanup();
  await open({ itemId: SOFA, dependencies: true, answer: { reason: "task-dependency-cycle" } });
  const first = screen.getAllByRole("listitem")[0]!;
  fireEvent.click(within(first).getByRole("combobox", { name: "Add a Task It Waits For" }));
  fireEvent.click(screen.getByRole("option", { name: "Cutting · another item" }));
  fireEvent.click(within(first).getByRole("button", { name: "Add" }));
  await waitFor(() => expect(within(first).queryByText("Cutting · another item")).toBeNull());
  void ARMCHAIR;
});

test("without the ways: Add Task disabled and dependencies read-only; nothing to list says so", async () => {
  await open({ itemId: SOFA, dependencies: true, create: false, write: false, names: {} });
  expect((screen.getByRole("button", { name: "Add Task" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
  expect(screen.getAllByText("Task").length).toBeGreaterThan(0);
  cleanup();
  await open({ itemId: "none", tasks: [] });
  expect(screen.getByRole("heading", { name: "No Tasks Yet" })).toBeTruthy();
  cleanup();
  await open({ tasks: [] });
  expect(screen.getByRole("heading", { name: "No Job Tasks" })).toBeTruthy();
  cleanup();
  render(<JobTaskListFallback locale="en" />);
  expect((screen.getByRole("button", { name: "Add Task" }) as HTMLButtonElement).disabled).toBe(true);
});
