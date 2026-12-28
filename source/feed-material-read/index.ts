import { formatQuantity } from "@sharadox/stock-web-library/stock-words";
import type { FeedEntry } from "@sharadox/work-web-library/feed-order/type";
import type { FeedMaterial, FeedMaterials } from "@sharadox/platform-web-library/feed-material-read/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { TaskMaterial } from "@sharadox/platform-web-library/task-material-read/type";

/** A material as `MaterialLocation` shows it: the quantity with its unit, and the first place it is kept. */
function shownMaterial(screen: PlatformScreen, material: TaskMaterial): FeedMaterial {
  const [place] = material.places;
  return {
    name: material.name,
    quantity: formatQuantity(material.quantity, material.unit, screen.locale),
    state: material.state,
    expectedOn: material.expectedOn,
    warehouse: place
      ? (screen.words[`platform.warehouse.${place.warehouseIdentifier}`] ?? place.warehouseIdentifier)
      : null,
    code: place?.code ?? null,
  };
}

/**
 * The feed's tasks' materials (what each needs, arrived or in stock, expected when and where), once the feed is
 * there: one `task-material-list` per job of the feed, all at once (`task:read`, or `open-job:read` for an open
 * job); a job the person may not read whole has each of its feed tasks read by itself (`assigned-task:read`, the
 * caller's own tasks), and a task still refused shows none. On the server: the page hands its Promise to `FeedBoard`.
 *
 * @example
 * const feed = screen.read<PlatformFeed>("feed-read", { locale });
 * <FeedBoard feed={feed} materials={readFeedMaterials(screen, feed)} … />
 */
export async function readFeedMaterials(screen: PlatformScreen, feed: Promise<PlatformFeed>): Promise<FeedMaterials> {
  const answer = await feed.catch(() => null);
  if (!answer) return {};
  const tasks = new Map<string, string[]>();
  for (const { task } of Object.values(answer.feed).flat() as FeedEntry[])
    tasks.set(task.jobId, [...(tasks.get(task.jobId) ?? []), task.id]);
  const read = (input: { jobId: string } | { taskId: string }) =>
    screen.read<{ items: TaskMaterial[] }>("task-material-list", input).then((page) => page.items);
  const found = await Promise.all(
    [...tasks].map(([jobId, taskIds]) =>
      read({ jobId }).catch(async () =>
        (await Promise.all(taskIds.map((taskId) => read({ taskId }).catch((): TaskMaterial[] => [])))).flat(),
      ),
    ),
  );
  const shown = new Set([...tasks.values()].flat());
  const materials: Record<string, FeedMaterial[]> = {};
  for (const material of found.flat())
    if (shown.has(material.taskId)) (materials[material.taskId] ??= []).push(shownMaterial(screen, material));
  return materials;
}

/**
 * The materials of a job's tasks or an item's (`task-material-list`), by task, as `MaterialLocation` shows them, for
 * the job's and the item's task lists; none when the account may not read them.
 *
 * @example
 * <JobTaskList … materials={readShownMaterials(screen, { jobId })} />
 */
export async function readShownMaterials(
  screen: PlatformScreen,
  input: { jobId: string } | { itemId: string },
): Promise<FeedMaterials> {
  const found = await screen
    .read<{ items: TaskMaterial[] }>("task-material-list", input)
    .then((page) => page.items)
    .catch((): TaskMaterial[] => []);
  const materials: Record<string, FeedMaterial[]> = {};
  for (const material of found) (materials[material.taskId] ??= []).push(shownMaterial(screen, material));
  return materials;
}
