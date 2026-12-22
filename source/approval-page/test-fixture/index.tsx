import { ApprovalPage } from "@sharadox/platform-web-library/approval-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WORK_APPROVAL } from "../../test-fixture/work-fixture";

/** The cushions' linen, Sand or Oat, waiting for Maria's choice. */
export default function ApprovalPageFixture() {
  return (
    <ApprovalPage
      screen={createFixtureScreen({ results: { "approval-read": WORK_APPROVAL } })}
      approvalId={WORK_APPROVAL.id}
    />
  );
}
