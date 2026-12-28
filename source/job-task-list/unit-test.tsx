// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { inSection, sectionHead } from "../test-fixture/section-frame";
import { Suspense } from "react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { JobTaskList, JobTaskListFallback } from "@sharadox/platform-web-library/job-task-list";
import { renderJob } from "../test-fixture/job-render";
import { ARMCHAIR, JOB, SOFA, TASK_TYPE_NAMES, TASKS } from "../test-fixture/job-fixture";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { FeedMaterial } from "@sharadox/platform-web-library/feed-material-read/type";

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
    inSection(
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
    ),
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

const MEASURING = TASKS.find((one) => one.itemId === null && one.position === 1)!.id;
const DELIVERY = TASKS.find((one) => one.itemId === null && one.position === 2)!.id;

type ShownMaterials = Readonly<Record<string, readonly FeedMaterial[]>>;
const READ_MATERIALS: ShownMaterials = {
  [DELIVERY]: [{ name: "Linen", quantity: "5 m", state: "in-stock", warehouse: "Workshop", code: "F-03" }],
};
const materialList = (
  perform: (name: string, input?: unknown) => Promise<Answer>,
  materials: Promise<ShownMaterials>,
) => (
  <JobTaskList
    locale="en"
    perform={perform}
    jobId={Promise.resolve(JOB)}
    tasks={Promise.resolve(TASKS as unknown as TaskSummary[])}
    taskTypes={Promise.resolve(TASK_TYPE_NAMES)}
    mayCreate={Promise.resolve(true)}
    mayWrite={Promise.resolve(true)}
    notes={Promise.resolve([
      {
        id: "n1",
        taskId: MEASURING,
        text: "Measured twice.",
        createdAt: "2027-01-04T10:00:00.000Z",
        author: "Nilson Teixeira",
      },
    ])}
    materials={materials}
    stockItems={STOCK_ITEMS}
  />
);
const STOCK_ITEMS = Promise.resolve([
  { id: "s1", name: "Linen", unit: "meter" as const },
  { id: "s2", name: "Foam", unit: "piece" as const },
]);
const withMaterials = async (answer: () => Promise<Answer> = async () => ({ result: { taskMaterialId: "m2" } })) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(answer);
  const drawn = await renderJob(materialList(perform, Promise.resolve(READ_MATERIALS)));
  /** The page's materials read again, as the page sends them after a change. */
  const reread = (materials: ShownMaterials) =>
    act(async () =>
      drawn.rerender(
        <ToastProvider label="Notifications" dismissLabel="Dismiss">
          <Suspense fallback={<p>Waiting</p>}>{materialList(perform, Promise.resolve(materials))}</Suspense>
        </ToastProvider>,
      ),
    );
  return Object.assign(perform, { reread });
};
const row = (name: string) => within(screen.getAllByText(name, { selector: "span" })[0]!.closest("li")!);

test("each task's notes with their authors and its materials, and Add Material for an account that may", async () => {
  let answer: (value: Answer) => void = () => {};
  const perform = await withMaterials(() => new Promise<Answer>((resolve) => (answer = resolve)));
  expect(row("Measuring").getByText("Measured twice.")).toBeTruthy();
  expect(row("Measuring").getByText("Nilson Teixeira · 4 January 2027")).toBeTruthy();
  expect(row("Delivery and Installation").getByText("Linen")).toBeTruthy();
  fireEvent.click(row("Delivery and Installation").getByRole("button", { name: "Add Material" }));
  const delivery = row("Delivery and Installation");
  fireEvent.click(delivery.getByRole("combobox", { name: "Stock Item" }));
  fireEvent.click(delivery.getByRole("option", { name: "Foam" }));
  const quantity = delivery.getByRole("spinbutton", { name: "Quantity" });
  fireEvent.change(quantity, { target: { value: "2" } });
  fireEvent.blur(quantity);
  fireEvent.click(delivery.getByRole("button", { name: "Add" }));
  expect(perform).toHaveBeenCalledWith("task-material-add", { taskId: DELIVERY, stockItemId: "s2", quantity: 2 });
  // Shown at once with a loader, then said once added.
  expect(row("Delivery and Installation").getByText("Foam")).toBeTruthy();
  expect(row("Delivery and Installation").getByText("Saving…")).toBeTruthy();
  await act(async () => answer({ result: { taskMaterialId: "m2" } }));
  expect(await screen.findByText("Material added.")).toBeTruthy();
  expect(refresh).toHaveBeenCalled();
  // Another, on another task, while the first still waits for the page to read the materials again.
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add Material" }));
  fireEvent.click(row("Measuring").getByRole("combobox", { name: "Stock Item" }));
  fireEvent.click(row("Measuring").getByRole("option", { name: "Linen" }));
  const length = row("Measuring").getByRole("spinbutton", { name: "Quantity" });
  fireEvent.change(length, { target: { value: "1" } });
  fireEvent.blur(length);
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add" }));
  await act(async () => answer({ result: { taskMaterialId: "m3" } }));
  expect(row("Measuring").getByText("Linen")).toBeTruthy();
  expect(row("Delivery and Installation").getAllByText("Foam")).toHaveLength(1);
  // Read again, the material shows where it is, and the one shown here gives way to it.
  await perform.reread({
    [DELIVERY]: [
      ...READ_MATERIALS[DELIVERY]!,
      { name: "Foam", quantity: "2", state: "in-stock", warehouse: "Workshop", code: "F-04" },
    ],
  });
  expect(row("Delivery and Installation").getAllByText("Foam")).toHaveLength(1);
  expect(row("Delivery and Installation").getByText(/F-04/)).toBeTruthy();
});

test("a refused material goes, saying why, and its form opens again as it was; Cancel closes the form", async () => {
  await withMaterials(async () => ({ reason: "scope" }));
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add Material" }));
  fireEvent.click(row("Measuring").getByRole("button", { name: "Cancel" }));
  expect(row("Measuring").queryByRole("combobox", { name: "Stock Item" })).toBeNull();
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add Material" }));
  fireEvent.click(row("Measuring").getByRole("combobox", { name: "Stock Item" }));
  fireEvent.click(row("Measuring").getByRole("option", { name: "Linen" }));
  const quantity = row("Measuring").getByRole("spinbutton", { name: "Quantity" });
  fireEvent.change(quantity, { target: { value: "1.5" } });
  fireEvent.blur(quantity);
  await act(async () => fireEvent.click(row("Measuring").getByRole("button", { name: "Add" })));
  // The material is gone (Linen is only the form's choice now).
  expect(
    row("Measuring")
      .queryAllByText("Linen")
      .every((node) => node.closest("form")),
  ).toBe(true);
  expect(refresh).not.toHaveBeenCalled();
  // The form is back with the stock item and the quantity chosen.
  expect(row("Measuring").getByRole("combobox", { name: "Stock Item" }).textContent).toContain("Linen");
  expect((row("Measuring").getByRole("spinbutton", { name: "Quantity" }) as HTMLInputElement).value).toMatch(/^1[.,]5/);
});

test("a material refused while another task's form is open doesn't take that form away", async () => {
  let answer: (value: Answer) => void = () => {};
  await withMaterials(() => new Promise<Answer>((resolve) => (answer = resolve)));
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add Material" }));
  fireEvent.click(row("Measuring").getByRole("combobox", { name: "Stock Item" }));
  fireEvent.click(row("Measuring").getByRole("option", { name: "Linen" }));
  const quantity = row("Measuring").getByRole("spinbutton", { name: "Quantity" });
  fireEvent.change(quantity, { target: { value: "1" } });
  fireEvent.blur(quantity);
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add" }));
  fireEvent.click(row("Delivery and Installation").getByRole("button", { name: "Add Material" }));
  await act(async () => answer({ reason: "scope" }));
  expect(row("Delivery and Installation").getByRole("combobox", { name: "Stock Item" })).toBeTruthy();
  expect(row("Measuring").queryByRole("combobox", { name: "Stock Item" })).toBeNull();
});

test("no Add Material while there is no stock item to choose (an account that can't read the stock, or none yet)", async () => {
  await renderJob(
    <JobTaskList
      locale="en"
      perform={vi.fn()}
      jobId={Promise.resolve(JOB)}
      tasks={Promise.resolve(TASKS as unknown as TaskSummary[])}
      taskTypes={Promise.resolve(TASK_TYPE_NAMES)}
      mayCreate={Promise.resolve(true)}
      mayWrite={Promise.resolve(true)}
      stockItems={Promise.resolve([])}
    />,
  );
  expect(screen.queryByRole("button", { name: "Add Material" })).toBeNull();
});

test("Add Material takes a quantity filled or pasted in at once (no need to leave the field), and Enter adds it", async () => {
  const perform = await withMaterials();
  fireEvent.click(row("Measuring").getByRole("button", { name: "Add Material" }));
  fireEvent.click(row("Measuring").getByRole("combobox", { name: "Stock Item" }));
  fireEvent.click(row("Measuring").getByRole("option", { name: "Linen" }));
  const quantity = row("Measuring").getByRole("spinbutton", { name: "Quantity" });
  const add = row("Measuring").getByRole("button", { name: "Add" }) as HTMLButtonElement;
  expect(add.disabled).toBe(true);
  // Enter with no quantity yet sends nothing.
  fireEvent.submit(quantity.closest("form")!);
  expect(perform).not.toHaveBeenCalled();
  // Pasted or filled in: an input event, no keystroke and no blur.
  fireEvent.input(quantity, { target: { value: "8" } });
  expect(add.disabled).toBe(false);
  // Enter in the field sends the form, as the Add button does.
  await act(async () => fireEvent.submit(quantity.closest("form")!));
  expect(perform).toHaveBeenCalledWith("task-material-add", { taskId: MEASURING, stockItemId: "s1", quantity: 8 });
  expect(await screen.findByText("Material added.")).toBeTruthy();
  expect(row("Measuring").getByText("Linen")).toBeTruthy();
});

test("Add Task sits in its page section's heading row, before the tasks; the fallback's too", async () => {
  await open();
  expect(sectionHead().contains(screen.getByRole("button", { name: "Add Task" }))).toBe(true);
  cleanup();
  await act(async () => render(inSection(<JobTaskListFallback locale="en" />)));
  expect(sectionHead().contains(screen.getByRole("button", { name: "Add Task" }))).toBe(true);
});
