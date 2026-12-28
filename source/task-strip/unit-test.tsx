// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { arrangeTaskStrip, TaskStrip } from "@sharadox/platform-web-library/task-strip";

afterEach(cleanup);

const TASKS = [
  { id: "cut", name: "Cutting", state: "finished", requiredTaskIds: [] },
  { id: "sew", name: "Sewing", state: "started", requiredTaskIds: ["cut"] },
  { id: "frame", name: "Carpentry", state: "ready", requiredTaskIds: [] },
  { id: "upholster", name: "Upholstery", state: "blocked", requiredTaskIds: ["sew", "frame", "elsewhere"] },
] as const;

test("tasks fall into columns by their dependencies, left to right, in their own order within a column", () => {
  expect(arrangeTaskStrip(TASKS)).toEqual([["cut", "frame"], ["sew"], ["upholster"]]);
  expect(arrangeTaskStrip([])).toEqual([]);
});

test("a loop of dependencies (which shouldn't exist) still ends", () => {
  expect(
    arrangeTaskStrip([
      { id: "a", requiredTaskIds: ["b"] },
      { id: "b", requiredTaskIds: ["a"] },
    ]),
  ).toEqual([["b"], ["a"]]);
});

test("the strip: each step a column, each task its state and what it comes after; the current one marked", () => {
  render(<TaskStrip locale="en" tasks={TASKS} currentId="sew" />);
  const strip = screen.getByRole("list", { name: "Tasks in Order" });
  const steps = within(strip).getAllByRole("listitem", { name: /^Step/ });
  expect(steps.map((step) => step.getAttribute("aria-label"))).toEqual(["Step 1", "Step 2", "Step 3"]);
  expect(steps[0]!.textContent).toContain("Cutting");
  expect(steps[0]!.textContent).toContain("Finished");
  expect(steps[2]!.textContent).toContain("After Sewing, Carpentry");
  expect(screen.getByText("Sewing").closest("[aria-current]")?.getAttribute("aria-current")).toBe("step");
});

test("a name of its own, in Portuguese; nothing without tasks", () => {
  render(<TaskStrip locale="pt" label="Tarefas do Sofá" tasks={TASKS.slice(0, 2)} />);
  expect(screen.getByRole("list", { name: "Tarefas do Sofá" }).textContent).toContain("Depois de Cutting");
  cleanup();
  const { container } = render(<TaskStrip locale="en" tasks={[]} />);
  expect(container.innerHTML).toBe("");
});
