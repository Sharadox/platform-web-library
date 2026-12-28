// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { announceTimer, TIMER_EVENT } from "@sharadox/platform-web-library/timer-announce";

test("a started or stopped timer is told to the page, so the timer bar shows it at once", () => {
  const heard = vi.fn();
  window.addEventListener(TIMER_EVENT, (event) => heard((event as CustomEvent).detail));
  const timer = { staffMemberId: "s", taskId: "t", jobId: "j", startedAt: new Date(0), task: "Sewing" };
  announceTimer(timer);
  announceTimer(null);
  expect(heard.mock.calls).toEqual([[timer], [null]]);
});
