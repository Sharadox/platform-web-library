import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import { WorkApprovalView } from "@sharadox/platform-web-library/work-approval-view";
import { readWorkFileGroups } from "@sharadox/platform-web-library/work-file-read";
import { WorkFileSection } from "@sharadox/platform-web-library/work-file-section";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { Approval } from "@sharadox/work-web-library/approval/type";
import type { ChangeOrder } from "@sharadox/work-web-library/change-order/type";
import type { ApprovalPageProperties } from "@sharadox/platform-web-library/approval-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/**
 * An approval's page for its client (`/<locale>/approval/<id>`, signed in): its title, description and, for a change
 * order, the items added, removed and repriced with the job's total before and after, and Approve or Reject with a
 * comment while it waits (`approval-read`, `change-order-read`, `approval-approve`, `approval-reject`, `own-work`).
 * Then its files, with Add Files for the client's own (`WorkFileSection`: uploads pass the server's checks, as on the
 * job's page; `file-list`, `file-read`, `file-upload-create`, `file-upload-complete`). A visitor without a session is
 * asked to sign in, then comes back here.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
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
  // The client's files with it (a photo of the room, a fabric they like), Add Files for theirs.
  const files = handleRejection(
    approval.then((found) =>
      readWorkFileGroups(screen, [{ thing: "approval", thingId: found.id, title: found.title }]),
    ),
  );
  return (
    <>
      <PageFollower />
      <PlatformSection
        id="approval"
        title={say(WORK_AREA_WORDS.section.oneApproval, locale)}
        description={null}
        hideTitle
        loading={say(PLATFORM_WORDS.common.loading, locale)}
        unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
      >
        <WorkSignInGate locale={locale} access={readWorkAccess(approval)} signInHref={signInHref}>
          <WorkApprovalView locale={locale} perform={perform} approvals={entries} />
        </WorkSignInGate>
      </PlatformSection>
      <PlatformSection
        id="file"
        title={say(WORK_AREA_WORDS.section.file, locale)}
        description={say(WORK_AREA_WORDS.description.approvalFile, locale)}
        loading={say(PLATFORM_WORDS.common.loading, locale)}
        unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
      >
        <WorkSignInGate locale={locale} access={readWorkAccess(approval)} quiet>
          <WorkFileSection locale={locale} perform={perform} groups={files} />
        </WorkSignInGate>
      </PlatformSection>
    </>
  );
}
