import type { ReactNode } from "react";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { ChangeOrder } from "@sharadox/work-web-library/change-order/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** An approval as its card shows it: the list's summary, with its description and the client's comment when read. */
export interface ApprovalCardApproval extends ApprovalSummary {
  description?: string | null;
  rejected?: { comment: string } | null;
}

export interface ApprovalCardProperties {
  locale: PlatformLocale;
  approval: ApprovalCardApproval;
  /** A change order's totals (`change-order-read`); null amounts (no `price:read`) are drawn as nothing. */
  changeOrder?: Pick<ChangeOrder, "totalBefore" | "totalAfter" | "difference"> | null;
  /** Where its title leads (the approval's page). */
  href?: string;
  /** Its buttons (Send to Client, Withdraw; Approve and Reject for the client), centered on the card's height. */
  actions?: ReactNode;
}
