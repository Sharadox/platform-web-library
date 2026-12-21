/** A priority the feed may be narrowed to: urgent (within the deadline window), raised (P above 0) or lowered (below). */
export type FeedPriority = "urgent" | "higher" | "lower";

/** Whose tasks: the person's own (assigned to them, or to nobody, of their task types) or those assigned to others. */
export type FeedPerson = "mine" | "others";

/**
 * How the feed is narrowed, kept in the address so a view can be shared: every list given must match (any value in
 * it), every list empty means everything.
 */
export interface FeedFilterValue {
  /** Task types (work types: Upholstery, Carpentry…), by id. */
  workTypeIds: string[];
  jobIds: string[];
  /** Clients (Parties), by id. */
  clientIds: string[];
  /** Tasks whose deadline is in this range (`yyyy-mm-dd`, "" for no bound); with any bound, those without one go. */
  deadline: { start: string; end: string };
  priorities: FeedPriority[];
  person: FeedPerson | null;
}

/** An address's query, as Next.js gives a page (`searchParams`) or as the browser has it. */
export type FeedFilterQuery = URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;
