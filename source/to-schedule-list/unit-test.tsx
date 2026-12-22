// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ToScheduleList } from "@sharadox/platform-web-library/to-schedule-list";
import { VISIT_TASKS } from "../test-fixture/schedule-fixture";

afterEach(cleanup);

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

type Answer = { result: unknown } | { reason: string };
const answering = (answers: Record<string, Answer> = {}) =>
  vi.fn(
    async (name: string): Promise<Answer> =>
      answers[name] ??
      (name === "appointment-slot-suggest"
        ? { result: { slots: [{ startsAt: "2027-01-14T09:00:00.000Z", endsAt: "2027-01-14T11:00:00.000Z" }] } }
        : { result: null }),
  );

const draw = async (tasks = VISIT_TASKS, mayWrite = true, perform = answering()) => {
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
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  return perform;
};

/** The card of the visit task without an appointment (Rui Costa's sofa delivery). */
const unbooked = () => within(screen.getByText("No Visit Yet").closest("section, article, div[class]")!.parentElement!);

test("a visit with none yet: Offer Slots books one with the free slots suggested, for the client to choose", async () => {
  const perform = await draw();
  expect(screen.getAllByRole("button", { name: "Offer Slots" })).toHaveLength(3);
  expect(screen.getAllByRole("button", { name: "Set Time" })).toHaveLength(3);
  await act(async () => fireEvent.click(unbooked().getByRole("button", { name: "Offer Slots" })));
  expect(perform).toHaveBeenCalledWith("appointment-slot-suggest", { durationMinutes: 120, count: 3 });
  const dialog = within(screen.getByRole("dialog", { name: "Offer Slots" }));
  await act(async () => fireEvent.submit(dialog.getByRole("button", { name: "Offer" }).closest("form")!));
  expect(perform).toHaveBeenCalledWith("task-appointment-create", {
    taskId: VISIT_TASKS[2]!.taskId,
    slots: [{ startsAt: new Date("2027-01-14T09:00:00Z"), endsAt: new Date("2027-01-14T11:00:00Z") }],
    outsideWorkingHours: false,
  });
  expect(screen.getByRole("status").textContent).toContain("offered");
  expect(refresh).toHaveBeenCalled();
});

test("a visit with none yet: Set Time books it at the time given; a refusal shows in words", async () => {
  const perform = await draw(
    VISIT_TASKS,
    true,
    answering({ "task-appointment-create": { reason: "address-missing" } }),
  );
  await act(async () => fireEvent.click(unbooked().getByRole("button", { name: "Set Time" })));
  const dialog = within(screen.getByRole("dialog", { name: "Set Time" }));
  fireEvent.change(dialog.getByRole("textbox", { name: "Start" }), { target: { value: "15/01/2027" } });
  fireEvent.click(dialog.getByRole("combobox", { name: "Time" }));
  fireEvent.click(screen.getByRole("option", { name: "10:00" }));
  await act(async () => fireEvent.click(dialog.getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("task-appointment-create", {
    taskId: VISIT_TASKS[2]!.taskId,
    startsAt: new Date("2027-01-15T10:00:00Z"),
    endsAt: new Date("2027-01-15T12:00:00Z"),
    outsideWorkingHours: false,
  });
  expect(screen.getByText("This job has no address yet: add the client's address to it first.")).toBeTruthy();
});

test("each visit to schedule: its appointment's card with Offer Slots and Set Time, or that it has none yet", async () => {
  await draw();
  expect(screen.getByText(VISIT_TASKS[0]!.title)).toBeTruthy();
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

test("Offer Slots without suggestions (refused, or the read failed) leaves the times to fill in", async () => {
  for (const suggest of [async () => ({ reason: "scope" }), async () => Promise.reject(new Error("offline"))]) {
    const perform = vi.fn(async (name: string) => (name === "appointment-slot-suggest" ? suggest() : { result: null }));
    await draw(VISIT_TASKS, true, perform as never);
    await act(async () => fireEvent.click(unbooked().getByRole("button", { name: "Offer Slots" })));
    const dialog = within(screen.getByRole("dialog", { name: "Offer Slots" }));
    expect(perform).toHaveBeenCalledWith("appointment-slot-suggest", { durationMinutes: 120, count: 3 });
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect((dialog.getByRole("button", { name: "Offer" }) as HTMLButtonElement).disabled).toBe(true);
    cleanup();
  }
});
