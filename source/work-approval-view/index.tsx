"use client";
import { ApprovalView } from "@sharadox/work-web-library/approval-view";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { WorkApprovalViewProperties } from "@sharadox/platform-web-library/work-approval-view/type";

/**
 * Approvals for their client, wired to the registry: work-web-library's `ApprovalView` (the title, kind, state and
 * description; a change order's items and the job's total before and after), with Approve (`approval-approve`, the
 * proof from the session) and Reject with a comment (`approval-reject`) while it is sent. Each answer shows at once
 * and goes back when refused, in words.
 *
 * @example
 * <WorkApprovalView locale="en" perform={screen.perform} approvals={entries} />
 */
export function WorkApprovalView({ locale, perform, approvals }: WorkApprovalViewProperties) {
  return (
    <ApprovalView
      locale={locale}
      approvals={approvals}
      onApprove={(approvalId) =>
        explainScreenAnswer(perform("approval-approve", { approvalId }), locale, WORK_WORDS.refusal)
      }
      onReject={(approvalId, comment) =>
        explainScreenAnswer(perform("approval-reject", { approvalId, comment }), locale, WORK_WORDS.refusal)
      }
    />
  );
}
