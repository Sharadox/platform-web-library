import type { ChangeOrder } from "@sharadox/work-web-library/change-order/type";
import type { ApprovalCardApproval } from "@sharadox/platform-web-library/approval-card/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** An approval with its change order's totals, when it is one. */
export interface JobApprovalEntry {
  approval: ApprovalCardApproval;
  changeOrder: Pick<ChangeOrder, "totalBefore" | "totalAfter" | "difference"> | null;
}

export interface JobApprovalSectionProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  jobId: Promise<string>;
  /** The job's approvals (`approval-list`, each read with `approval-read` and `change-order-read`). */
  approvals: Promise<JobApprovalEntry[]>;
  /** Whether the account may add approvals (`approval:create`). */
  mayCreate: Promise<boolean>;
  /** Whether it may send and withdraw them (`approval:write`). */
  mayWrite: Promise<boolean>;
}
