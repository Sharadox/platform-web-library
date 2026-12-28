import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";

/** What a client's job's files are read for: the job, its pieces and its approvals. */
export interface WorkFileOwners {
  jobId: string;
  items: readonly Pick<Item, "id" | "description">[];
  approvals: readonly Pick<ApprovalSummary, "id" | "title">[];
}
