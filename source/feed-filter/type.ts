/** A priority the feed may be narrowed to: raised (P above 0) or lowered (below). */
export type FeedPriority = "higher" | "lower";

/**
 * How the feed is narrowed, kept in the address so a view can be shared: every list given must match (any value in
 * it), every list empty means everything (work types: the person's own).
 */
export interface FeedFilterValue {
  /** Work types (Upholstery, Carpentry…, `work-type-list`), by id; none: the person's own. */
  workTypeIds: string[];
  /** Every work type, the person's own and the chosen ones aside. */
  everyWorkType: boolean;
  /** Task types, by id. */
  taskTypeIds: string[];
  jobIds: string[];
  /** Clients (Parties), by id. */
  clientIds: string[];
  /** Tasks whose deadline is in this range (`yyyy-mm-dd`, "" for no bound); with any bound, those without one go. */
  deadline: { start: string; end: string };
  /** Tasks assigned to one of these people (Accounts), by id. */
  assigneeIds: string[];
  /** Only urgent tasks. */
  urgent: boolean;
  priority: FeedPriority | null;
}

/** An address's query, as Next.js gives a page (`searchParams`) or as the browser has it. */
export type FeedFilterQuery = URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;
