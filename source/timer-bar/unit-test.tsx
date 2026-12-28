// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { announceTimer } from "@sharadox/platform-web-library/timer-announce";
import { TimerBar } from "@sharadox/platform-web-library/timer-bar";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { RunningTimer } from "@sharadox/platform-web-library/timer-bar/type";
import { hydrationProblems } from "../test-fixture/hydration-check";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => refresh.mockReset());
afterEach(cleanup);

const STARTED = new Date("2027-01-04T09:00:00Z").getTime();
const TIMER: RunningTimer = {
  staffMemberId: "staff-1",
  taskId: "task-1",
  jobId: "job-1",
  startedAt: new Date(STARTED).toISOString(),
  task: "Upholstery",
  item: "Three-seat sofa",
  job: "1012",
};

const draw = async (
  timer: RunningTimer | null,
  perform: PlatformPerform = vi.fn(async () => ({ result: null })),
  now = () => STARTED + 42 * 60_000 + 13_000,
) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <TimerBar locale="en" timer={Promise.resolve(timer)} perform={perform} jobHref="/en/job/" now={now} />
      </ToastProvider>,
    ),
  );
  return perform;
};

test("the running timer: its task, item and job, the time so far, and Stop Timer", async () => {
  await draw(TIMER);
  const bar = screen.getByRole("region", { name: "Running Timer" });
  expect(bar.textContent).toContain("Running");
  expect(bar.textContent).toContain("Upholstery");
  expect(bar.textContent).toContain("Three-seat sofa");
  expect(screen.getByRole("link", { name: "1012" }).getAttribute("href")).toBe("/en/job/job-1");
  expect(screen.getByRole("timer").textContent).toBe("0:42:13");
});

test("nothing when no timer runs", async () => {
  await draw(null);
  expect(screen.queryByRole("region", { name: "Running Timer" })).toBeNull();
});

test("the time ticks every second", async () => {
  vi.useFakeTimers();
  let now = STARTED + 3_599_000;
  await draw({ ...TIMER, item: null, job: null, task: null }, undefined, () => now);
  expect(screen.getByRole("timer").textContent).toBe("0:59:59");
  expect(screen.getByRole("region", { name: "Running Timer" }).textContent).toContain("Running Timer");
  expect(screen.queryByRole("link")).toBeNull();
  now += 3_601_000;
  await act(async () => vi.advanceTimersByTime(1_000));
  expect(screen.getByRole("timer").textContent).toBe("2:00:00");
  vi.useRealTimers();
});

test("Stop Timer hides it at once, stops it, says so and refreshes the page's data", async () => {
  const perform = await draw(TIMER);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Stop Timer" })));
  expect(perform).toHaveBeenCalledWith("time-entry-stop", { staffMemberId: "staff-1" });
  expect(screen.queryByRole("region", { name: "Running Timer" })).toBeNull();
  expect(screen.getByText("Timer stopped.")).toBeTruthy();
  expect(refresh).toHaveBeenCalled();
});

test("a refused stop puts the timer back and says why", async () => {
  await draw(
    TIMER,
    vi.fn(async () => ({ reason: "time-entry-not-running" })),
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Stop Timer" })));
  expect(screen.getByRole("region", { name: "Running Timer" })).toBeTruthy();
  expect(screen.getByText("No timer is running.")).toBeTruthy();
  expect(refresh).not.toHaveBeenCalled();
});

test("a timer started or stopped elsewhere on the page shows at once", async () => {
  await draw(null);
  await act(async () => announceTimer(TIMER));
  expect(screen.getByRole("region", { name: "Running Timer" })).toBeTruthy();
  await act(async () => announceTimer(null));
  expect(screen.queryByRole("region", { name: "Running Timer" })).toBeNull();
});

test("a new reading of the timer (the page's data refreshed) replaces what showed", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  const first = Promise.resolve(TIMER);
  const { rerender } = await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <TimerBar locale="pt" timer={first} perform={perform} />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("region", { name: "Cronómetro a Contar" }).textContent).toContain("1012");
  const next = Promise.resolve({ ...TIMER, task: "Costura" });
  await act(async () =>
    rerender(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <TimerBar locale="pt" timer={next} perform={perform} />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("region", { name: "Cronómetro a Contar" }).textContent).toContain("Costura");
});

// The server draws the bar a moment before the browser hydrates it: the time so far differs by then, so it is written
// only once the bar is in the browser (else hydration fails, React's #418, on every page of a worker with a timer).
test("drawn on the server, it hydrates as drawn: the time so far is written once in the browser", async () => {
  let clock = STARTED + 42 * 60_000;
  const now = () => (clock += 3_000);
  const timer = Promise.resolve(TIMER);
  const tree = (
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <TimerBar locale="en" timer={timer} perform={vi.fn()} jobHref="/en/job/" now={now} />
    </ToastProvider>
  );
  expect(await hydrationProblems(tree)).toEqual([]);
});
