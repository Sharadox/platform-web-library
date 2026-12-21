import type {
  FeedFilterQuery,
  FeedFilterValue,
  FeedPerson,
  FeedPriority,
} from "@sharadox/platform-web-library/feed-filter/type";

/** The whole feed: nothing narrowed. */
export const EMPTY_FEED_FILTER: FeedFilterValue = {
  workTypeIds: [],
  jobIds: [],
  clientIds: [],
  deadline: { start: "", end: "" },
  priorities: [],
  person: null,
};

/** The most values one list keeps. */
const MAXIMUM = 50;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const PRIORITIES: readonly string[] = ["urgent", "higher", "lower"] satisfies FeedPriority[];
const PEOPLE: readonly string[] = ["mine", "others"] satisfies FeedPerson[];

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

/**
 * The feed's filter from the page's address (`?work-type=<id>,<id>&job=…&client=…&deadline-start=yyyy-mm-dd&
 * deadline-end=…&priority=urgent,higher&person=mine|others`), as Next.js gives it (`searchParams`) or as
 * `URLSearchParams`. What can't be a filter is left out, so any address opens a feed.
 *
 * @example
 * readFeedFilter(await searchParams); // { workTypeIds: ["0190…"], …, person: null }
 */
export function readFeedFilter(query: FeedFilterQuery): FeedFilterValue {
  const person = oneOf(query, "person", (value) => PEOPLE.includes(value));
  return {
    workTypeIds: listOf(query, "work-type", (value) => ID.test(value)),
    jobIds: listOf(query, "job", (value) => ID.test(value)),
    clientIds: listOf(query, "client", (value) => ID.test(value)),
    deadline: {
      start: oneOf(query, "deadline-start", (value) => DAY.test(value)),
      end: oneOf(query, "deadline-end", (value) => DAY.test(value)),
    },
    priorities: listOf(query, "priority", (value) => PRIORITIES.includes(value)) as FeedPriority[],
    person: (person || null) as FeedPerson | null,
  };
}
