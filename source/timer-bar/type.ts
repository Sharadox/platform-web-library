import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The person's running timer, as the bar shows it (`readRunningTimer`). */
export interface RunningTimer {
  /** Whose timer: what Stop Timer stops. */
  staffMemberId: string;
  taskId: string;
  jobId: string;
  /** When it started (a `Date`, or its ISO text). */
  startedAt: Date | string;
  /** Its task type's name, when the person may read it. */
  task?: string | null;
  /** Its item's description. */
  item?: string | null;
  /** Its job's number. */
  job?: string | null;
}

export interface TimerBarProperties {
  locale: PlatformLocale;
  /** The running timer, on its way (`readRunningTimer(screen)`), or null. */
  timer: Promise<RunningTimer | null>;
  /** The site's server action (`screen.perform`). */
  perform: PlatformPerform;
  /** Where a job's page is: its id is added after (`/en/job/`); without it, the number alone. */
  jobHref?: string;
  /** The time now in milliseconds (`Date.now` unless told: a fixed one for pictures). */
  now?: () => number;
}
