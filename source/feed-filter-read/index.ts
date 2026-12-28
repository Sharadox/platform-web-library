import type { FeedFilterQuery, FeedFilterValue, FeedPriority } from "@sharadox/platform-web-library/feed-filter/type";

/** The default feed: the person's own work types, nothing else narrowed. */
export const EMPTY_FEED_FILTER: FeedFilterValue = {
  workTypeIds: [],
  everyWorkType: false,
  taskTypeIds: [],
  jobIds: [],
  clientIds: [],
  deadline: { start: "", end: "" },
  assigneeIds: [],
  urgent: false,
  priority: null,
};

/** The most values one list keeps. */
const MAXIMUM = 50;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const PRIORITIES: readonly string[] = ["higher", "lower"] satisfies FeedPriority[];

/** Every value a parameter has, repeated or comma-separated. */
function valuesOf(query: FeedFilterQuery, name: string): string[] {
  const given = query instanceof URLSearchParams ? query.getAll(name) : [query[name] ?? []].flat();
  return given.flatMap((value) => value.split(","));
}

/** A parameter's values that are right, each once. */
const listOf = (query: FeedFilterQuery, name: string, right: (value: string) => boolean) =>
  [...new Set(valuesOf(query, name).filter(right))].slice(0, MAXIMUM);

/** A parameter's one value, if it is right. */
const oneOf = (query: FeedFilterQuery, name: string, right: (value: string) => boolean) =>
  valuesOf(query, name).find(right) ?? "";

/** Whether a flag is on (`=true`). */
const flagOf = (query: FeedFilterQuery, name: string) => oneOf(query, name, (value) => value === "true") !== "";

/**
 * The feed's filter from the page's address (`?work-type=<id>,<id>` or `?every-work-type=true`, `&task-type=…&job=…&
 * client=…&deadline-start=yyyy-mm-dd&deadline-end=…&person=<account id>,…&urgent=true&priority=higher|lower`), as
 * Next.js gives it (`searchParams`) or as `URLSearchParams`. What can't be a filter is left out, so any address opens
 * a feed. Never a Role: the feed is filtered by work type (owner's decision, 2026-12-21).
 *
 * @example
 * readFeedFilter(await searchParams); // { workTypeIds: ["0190…"], everyWorkType: false, …, priority: null }
 */
export function readFeedFilter(query: FeedFilterQuery): FeedFilterValue {
  const everyWorkType = flagOf(query, "every-work-type");
  const priority = oneOf(query, "priority", (value) => PRIORITIES.includes(value));
  return {
    workTypeIds: everyWorkType ? [] : listOf(query, "work-type", (value) => ID.test(value)),
    everyWorkType,
    taskTypeIds: listOf(query, "task-type", (value) => ID.test(value)),
    jobIds: listOf(query, "job", (value) => ID.test(value)),
    clientIds: listOf(query, "client", (value) => ID.test(value)),
    deadline: {
      start: oneOf(query, "deadline-start", (value) => DAY.test(value)),
      end: oneOf(query, "deadline-end", (value) => DAY.test(value)),
    },
    assigneeIds: listOf(query, "person", (value) => ID.test(value)),
    urgent: flagOf(query, "urgent"),
    priority: (priority || null) as FeedPriority | null,
  };
}
