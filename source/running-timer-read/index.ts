import type { TaskDetail } from "@sharadox/work-web-library/task/type";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { RunningTimer } from "@sharadox/platform-web-library/timer-bar/type";

/** A read the person may not do (or that failed) as nothing. */
const quietly = <Result>(reading: Promise<Result>): Promise<Result | null> => reading.catch(() => null);

/**
 * The person's running timer as `TimerBar` shows it, through the registry: `time-entry-running-read`, then the
 * person's feed of its job (`feed-read`, for the task type's and item's names and the job's number); a task outside
 * that feed reads `task-read` and `job-read` instead. What the person may not read is left out; null when no timer
 * runs. On the server: the layout hands its Promise to the bar, never awaiting it.
 *
 * @example
 * <TimerBar locale={screen.locale} timer={readRunningTimer(screen)} perform={screen.perform} />
 */
export async function readRunningTimer(screen: PlatformScreen): Promise<RunningTimer | null> {
  const entry = await quietly(screen.read<TimeEntry | null>("time-entry-running-read", {}));
  if (!entry) return null;
  const answer = await quietly(
    screen.read<PlatformFeed>("feed-read", { filter: { jobIds: [entry.jobId] }, locale: screen.locale }),
  );
  const entries = answer ? Object.values(answer.feed).flat() : [];
  const found = entries.find(({ task }) => task.id === entry.taskId)?.task;
  const [task, job] = found
    ? [found, { number: found.jobNumber }]
    : await Promise.all([
        quietly(screen.read<Pick<TaskDetail, "taskTypeId" | "itemId">>("task-read", { taskId: entry.taskId })),
        quietly(screen.read<{ number: string }>("job-read", { jobId: entry.jobId })),
      ]);
  return {
    staffMemberId: entry.staffMemberId,
    taskId: entry.taskId,
    jobId: entry.jobId,
    startedAt: entry.startedAt,
    task: (task && answer?.names.taskTypes[task.taskTypeId]) ?? null,
    item: (task?.itemId && answer?.names.items[task.itemId]) || null,
    job: job?.number ?? null,
  };
}
