// @vitest-environment happy-dom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { WorkItemList } from "@sharadox/platform-web-library/work-item-list";
import { WORK_ITEMS, WORK_TASK_TYPES, WORK_TASKS } from "../test-fixture/work-fixture";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";

afterEach(cleanup);

const draw = async (items: readonly Item[], tasks: readonly TaskSummary[] | null, names = WORK_TASK_TYPES) =>
  act(async () =>
    render(
      <WorkItemList
        locale="en"
        items={Promise.resolve(items)}
        tasks={Promise.resolve(tasks)}
        taskTypes={Promise.resolve(names)}
      />,
    ),
  );

test("each piece with its state, its steps in order and what it waits for, in the client's words", async () => {
  await draw(WORK_ITEMS, WORK_TASKS);
  const cards = screen
    .getAllByRole("listitem")
    .filter((element) => element.parentElement?.getAttribute("aria-label") === "Pieces");
  expect(cards).toHaveLength(3);
  const sofa = within(cards[0]!);
  expect(sofa.getByText(WORK_ITEMS[0]!.description)).toBeTruthy();
  expect(sofa.getAllByText("Blocked").length).toBeGreaterThan(0);
  expect(sofa.getByText("Strip Old Fabric")).toBeTruthy();
  expect(sofa.getByText("Waiting for Material From the Supplier")).toBeTruthy();
  expect(within(cards[1]!).getByText("4.2 m")).toBeTruthy();
  expect(within(cards[2]!).getByText("Waiting for Your Approval")).toBeTruthy();
});

test("without the tasks, the pieces alone; steps without names are numbered; canceled and changed pieces say so", async () => {
  await draw([WORK_ITEMS[0]!, { ...WORK_ITEMS[1]!, canceled: true }, { ...WORK_ITEMS[2]!, pendingChange: true }], null);
  expect(screen.queryByRole("list", { name: "Steps in Order" })).toBeNull();
  expect(screen.getByText("Canceled")).toBeTruthy();
  expect(screen.getByText("Pending Change")).toBeTruthy();
  cleanup();
  await draw(WORK_ITEMS, WORK_TASKS, {});
  expect(screen.getAllByText("Step 1").length).toBeGreaterThan(0);
});

test("no pieces yet says so", async () => {
  await draw([], []);
  expect(screen.getByText("No Pieces Yet")).toBeTruthy();
});

test("a step waiting for another says so once, in the steps (after it, by its task type), never again below", async () => {
  const [first, second] = [WORK_TASKS[0]!, WORK_TASKS[1]!];
  await draw(
    [WORK_ITEMS[0]!],
    [
      { ...first, state: "ready" },
      {
        ...second,
        blockers: [
          { kind: "dependency", subjectId: first.id, expectedOn: null },
          { kind: "dependency", subjectId: "elsewhere", expectedOn: null },
          { kind: "dependency", subjectId: null, expectedOn: null },
        ],
      },
    ],
  );
  expect(screen.queryByText("Waiting for Strip Old Fabric")).toBeNull();
  expect(screen.queryByText(/^Waiting for/)).toBeNull();
  expect(screen.getByText(/After Strip Old Fabric/)).toBeTruthy();
});
