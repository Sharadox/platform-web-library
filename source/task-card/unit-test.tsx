// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { TaskCard } from "@sharadox/platform-web-library/task-card";

afterEach(cleanup);

test("a task's card: its name, state, job, client, item, deadline, priority, blockers, materials and buttons", () => {
  render(
    <TaskCard
      locale="en"
      id="task-1"
      name="Upholstery"
      state="blocked"
      job={{ number: "LPD-2027-0012", href: "/en/job/1" }}
      client="Maria Fernandes"
      item="Three-seat sofa"
      photo={<img alt="The sofa" src="sofa.webp" />}
      deadline="2027-01-04"
      urgent
      priority={2}
      blockers={[{ kind: "material", subject: "Linen Fabric" }]}
      materials={[{ name: "Linen Fabric", state: "pending", expectedOn: "2027-01-03" }]}
      actions={<button type="button">Start</button>}
    >
      <p>Note</p>
    </TaskCard>,
  );
  const card = screen.getByRole("article", { name: "Upholstery" });
  expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Upholstery");
  for (const text of [
    "Blocked",
    "Urgent",
    "Due 4 January 2027",
    "Priority 2",
    "Maria Fernandes",
    "Three-seat sofa",
    "Waiting for Linen Fabric From the Supplier",
    "Not Arrived Yet",
    "Note",
  ])
    expect(card.textContent).toContain(text);
  expect(screen.getByRole("link", { name: "LPD-2027-0012" }).getAttribute("href")).toBe("/en/job/1");
  expect(screen.getByRole("img", { name: "The sofa" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
  expect(screen.getByRole("group", { name: "Materials" })).toBeTruthy();
});

test("a bare card: no job link, no priority at 0, no blockers or materials, for a client, at another level", () => {
  render(
    <TaskCard
      locale="pt"
      id="task-2"
      name="Costura"
      state="ready"
      headingLevel={4}
      job={{ number: "LPD-2027-0013" }}
      priority={0}
      audience="client"
      blockers={[{ kind: "approval" }]}
    />,
  );
  const card = screen.getByRole("article", { name: "Costura" });
  expect(screen.getByRole("heading", { level: 4 })).toBeTruthy();
  expect(card.textContent).toContain("Pronta");
  expect(card.textContent).toContain("LPD-2027-0013");
  expect(card.textContent).toContain("À Espera da Sua Aprovação");
  expect(card.textContent).not.toContain("Prioridade");
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.queryByRole("group")).toBeNull();
});

test("a lower priority shows with its sign", () => {
  render(<TaskCard locale="en" id="task-3" name="Carpentry" state="scheduled" priority={-1} />);
  expect(screen.getByRole("article").textContent).toContain("Priority −1");
});
