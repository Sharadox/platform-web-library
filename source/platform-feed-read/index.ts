import { readFeed } from "@sharadox/work-web-library/feed-read";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import type { Kysely } from "kysely";
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import type { PlatformFeed, PlatformFeedReadInput } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The signed-in person's feed (work-web-library's `readFeed`, with the platform's blockers and dates) and its names:
 * each task type's words in the locale (`platform.task_type.<identifier>` in the configuration's `words`, else the
 * identifier) and each listed item's description, as `FeedView` takes them. The Account and its Roles come from the
 * trusted context, never from input: without an Account it refuses `caller-missing`.
 *
 * @example
 * const { feed, names } = await readPlatformFeed(server, context, { locale: "pt" });
 */
export async function readPlatformFeed(
  server: PlatformServer,
  context: OperationContext,
  { filter, locale = server.configuration.company.locales[0]! }: PlatformFeedReadInput = {},
): Promise<PlatformFeed> {
  if (!context.accountId) throw new WorkRefusal("caller-missing");
  const { options } = createPlatformFlow(server);
  const database = server.database as unknown as Kysely<WorkDatabase>;
  const feed = await readFeed(
    database,
    { accountId: context.accountId, roleIds: context.roleIds, ...(filter ? { filter } : {}) },
    options.workOperations,
  );
  const words = server.configuration.words[locale] ?? {};
  const taskTypes = await database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const entries = [...feed.now, ...feed.next, ...feed.onHold, ...feed.assignedToOthers];
  const itemIds = [...new Set(entries.flatMap(({ task }) => (task.itemId ? [task.itemId] : [])))];
  const items =
    itemIds.length === 0
      ? []
      : await database.selectFrom("item").select(["id", "description"]).where("id", "in", itemIds).execute();
  return {
    feed,
    names: {
      taskTypes: Object.fromEntries(
        taskTypes.map(({ id, identifier }) => [id, words[`platform.task_type.${identifier}`] ?? identifier]),
      ),
      items: Object.fromEntries(items.map(({ id, description }) => [id, description])),
    },
  };
}
