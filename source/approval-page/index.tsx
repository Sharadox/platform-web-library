import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import { WorkApprovalView } from "@sharadox/platform-web-library/work-approval-view";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { Approval } from "@sharadox/work-web-library/approval/type";
import type { ChangeOrder } from "@sharadox/work-web-library/change-order/type";
import type { ApprovalPageProperties } from "@sharadox/platform-web-library/approval-page/type";

/**
 * An approval's page for its client (`/<locale>/approval/<id>`, signed in): its title, description and, for a change
 * order, the items added, removed and repriced with the job's total before and after, and Approve or Reject with a
 * comment while it waits (`approval-read`, `change-order-read`, `approval-approve`, `approval-reject`, `own-work`).
 * The files shown with it (fabric photos, samples) wait for a file operation. A visitor without a session is asked to
 * sign in, then comes back here.
 *
 * @example
 * // src/app/[locale]/(platform)/approval/[id]/page.tsx
 * <ApprovalPage screen={screen} approvalId={(await params).id} signInHref={signInAddress(path)} />
 */
export function ApprovalPage({ screen, approvalId, signInHref }: ApprovalPageProperties) {
  const { locale, perform } = screen;
  const approval = handleRejection(screen.read<Approval>("approval-read", { approvalId }));
  const entries = handleRejection(
    approval.then(async (found) => [
      {
        approval: found,
        changeOrder: found.changeOrderId
          ? await screen.read<ChangeOrder>("change-order-read", { changeOrderId: found.changeOrderId })
          : null,
      },
    ]),
  );
  return (
    <PlatformSection
      id="approval"
      title={say(WORK_AREA_WORDS.section.oneApproval, locale)}
      hideTitle
      loading={say(PLATFORM_WORDS.common.loading, locale)}
      unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
    >
      <WorkSignInGate locale={locale} access={readWorkAccess(approval)} signInHref={signInHref}>
        <WorkApprovalView locale={locale} perform={perform} approvals={entries} />
      </WorkSignInGate>
    </PlatformSection>
  );
}
