// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ToScheduleList } from "@sharadox/platform-web-library/to-schedule-list";
import { VISIT_TASKS } from "../test-fixture/schedule-fixture";

afterEach(cleanup);

const draw = async (tasks = VISIT_TASKS, mayWrite = true) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ToScheduleList
          locale="en"
          timeZone="Europe/Lisbon"
          tasks={Promise.resolve(tasks)}
          names={Promise.resolve({ teams: {}, people: {}, vehicles: {} })}
          durationMinutes={120}
          slotsOffered={3}
          mayWrite={Promise.resolve(mayWrite)}
          perform={vi.fn()}
        />
      </ToastProvider>,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
};

test("each visit to schedule: its appointment's card with Offer Slots and Set Time, or that it has none yet", async () => {
  await draw();
  expect(screen.getByText(VISIT_TASKS[0]!.title)).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Offer Slots" })).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "Set Time" })).toHaveLength(2);
  expect(screen.getByText("No Visit Yet")).toBeTruthy();
  expect(document.body.textContent).toContain("Rui Costa");
  expect(document.body.textContent).toContain("14 Jan 2027");
});

test("an account that may not change visits sees them without buttons", async () => {
  await draw(VISIT_TASKS, false);
  expect(screen.queryByRole("button", { name: "Offer Slots" })).toBeNull();
});

test("with nothing to schedule it says so", async () => {
  await draw([]);
  expect(screen.getByText("Nothing to Schedule")).toBeTruthy();
});
