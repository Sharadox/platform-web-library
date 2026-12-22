import type { ApprovalViewEntry } from "@sharadox/work-web-library/approval-view/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkApprovalViewProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The approvals with their change orders (`approval-read`, `change-order-read`), on their way. */
  approvals: Promise<ApprovalViewEntry[]>;
}
