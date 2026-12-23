import type { FeedEntry } from "@sharadox/work-web-library/feed-order/type";
import type { FeedNotes, TaskNote } from "@sharadox/platform-web-library/feed-note-read/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/**
 * The feed's tasks' notes with their authors (More's Add Note writes them), once the feed is there: one
 * `task-note-list` per job of the feed, all at once; a job the person may not read whole has each of its feed tasks
 * read by itself (the caller's own tasks), and a task still refused shows none. On the server: the page hands its
 * Promise to `FeedBoard`.
 *
 * @example
 * <FeedBoard feed={feed} notes={readFeedNotes(screen, feed)} … />
 */
export async function readFeedNotes(screen: PlatformScreen, feed: Promise<PlatformFeed>): Promise<FeedNotes> {
  const answer = await feed.catch(() => null);
  if (!answer) return {};
  const tasks = new Map<string, string[]>();
  for (const { task } of Object.values(answer.feed).flat() as FeedEntry[])
    tasks.set(task.jobId, [...(tasks.get(task.jobId) ?? []), task.id]);
  const read = (input: { jobId: string } | { taskId: string }) =>
    screen.read<{ items: TaskNote[] }>("task-note-list", input).then((page) => page.items);
  const found = await Promise.all(
    [...tasks].map(([jobId, taskIds]) =>
      read({ jobId }).catch(async () =>
        (await Promise.all(taskIds.map((taskId) => read({ taskId }).catch((): TaskNote[] => [])))).flat(),
      ),
    ),
  );
  const shown = new Set([...tasks.values()].flat());
  const notes: Record<string, TaskNote[]> = {};
  for (const note of found.flat()) if (shown.has(note.taskId)) (notes[note.taskId] ??= []).push(note);
  return notes;
}
