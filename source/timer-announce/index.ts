import type { RunningTimer } from "@sharadox/platform-web-library/timer-bar/type";

/** The page's event telling the timer bar a timer started (its detail the timer) or stopped (null). */
export const TIMER_EVENT = "platform-timer-change";

/**
 * Tells the page's `TimerBar` that a timer started or stopped, so it shows at once (before the page's data is read
 * again). In the browser only.
 *
 * @example
 * announceTimer({ staffMemberId, taskId, jobId, startedAt: new Date(), task: "Sewing", job: "LPD-2027-0012" });
 * announceTimer(null); // stopped
 */
export function announceTimer(timer: RunningTimer | null): void {
  window.dispatchEvent(new CustomEvent<RunningTimer | null>(TIMER_EVENT, { detail: timer }));
}
