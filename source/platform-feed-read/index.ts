import { readFeed } from "@sharadox/work-web-library/feed-read";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import type { Kysely } from "kysely";
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { readAccountWorkTypes } from "@sharadox/platform-web-library/staff-work-type-read";
import type { Feed, FeedEntry } from "@sharadox/work-web-library/feed-order/type";
import type { PlatformFeed, PlatformFeedReadInput } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The signed-in person's feed (work-web-library's `readFeed`, with the platform's blockers and dates: what their Roles
 * may do and what is assigned to them), narrowed (owner's decision, 2026-12-21: "filtered by work type … and any
 * other possible thing, instead of just role"): by work type, by default the person's own (their staff member's,
 * `work_type_staff_member`; tasks assigned to them stay), unless `everyWorkType` or other `workTypeIds` are asked
 * for; by assignee, priority and urgency; and by the work's own filter. With its names: each task type's and work
 * type's words in the locale (`platform.task_type.<identifier>`, `platform.work_type.<identifier>` in the
 * configuration's `words`, else the identifier) and each listed item's description, as `FeedView` takes them. The
 * Account and its Roles come from the trusted context, never from input: without an Account it refuses
 * `caller-missing`.
 *
 * @example
 * const { feed, names, workTypeIds } = await readPlatformFeed(server, context, { locale: "pt", urgent: true });
 */
export async function readPlatformFeed(
  server: PlatformServer,
  context: OperationContext,
  input: PlatformFeedReadInput = {},
): Promise<PlatformFeed> {
  const { filter, locale = server.configuration.company.locales[0]!, assigneeIds, minimumPriority, urgent } = input;
  const accountId = context.accountId;
  if (!accountId) throw new WorkRefusal("caller-missing");
  const { options } = createPlatformFlow(server);
  const database = server.database as unknown as Kysely<WorkDatabase>;
  const read = await readFeed(
    database,
    { accountId, roleIds: context.roleIds, ...(filter ? { filter } : {}) },
    options.workOperations,
  );
  const own = input.workTypeIds === undefined && !input.everyWorkType;
  const chosen = input.everyWorkType
    ? []
    : (input.workTypeIds ?? (await readAccountWorkTypes(server.database, accountId)));
  const taskTypesOf =
    chosen.length === 0
      ? null
      : new Set(
          (
            await server.database
              .selectFrom("work_type_task_type")
              .select("task_type_id")
              .where("work_type_id", "in", chosen)
              .execute()
          ).map(({ task_type_id }) => task_type_id),
        );
  const kept = ({ task, priority, urgent: isUrgent }: FeedEntry) =>
    (taskTypesOf === null || taskTypesOf.has(task.taskTypeId) || (own && task.assigneeIds.includes(accountId))) &&
    (assigneeIds === undefined || task.assigneeIds.some((assignee) => assigneeIds.includes(assignee))) &&
    (minimumPriority === undefined || priority >= minimumPriority) &&
    (urgent === undefined || isUrgent === urgent);
  const feed: Feed = {
    now: read.now.filter(kept),
    next: read.next.filter(kept),
    onHold: read.onHold.filter(kept),
    assignedToOthers: read.assignedToOthers.filter(kept),
  };
  const words = server.configuration.words[locale] ?? {};
  const taskTypes = await database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const workTypes = await server.database.selectFrom("work_type").select(["id", "identifier"]).execute();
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
      workTypes: Object.fromEntries(
        workTypes.map(({ id, identifier }) => [id, words[`platform.work_type.${identifier}`] ?? identifier]),
      ),
      items: Object.fromEntries(items.map(({ id, description }) => [id, description])),
    },
    workTypeIds: taskTypesOf === null ? null : [...chosen],
  };
}
