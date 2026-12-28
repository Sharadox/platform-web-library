import { ApprovalPage } from "@sharadox/platform-web-library/approval-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WORK_APPROVAL } from "../../test-fixture/work-fixture";

/** The cushions' linen, Sand or Oat, waiting for Maria's choice. */
export default function ApprovalPageFixture() {
  return (
    <ApprovalPage
      screen={createFixtureScreen({
        results: {
          "approval-read": WORK_APPROVAL,
          "file-list": {
            items: [{ fileId: "f2", contentType: "application/pdf", byteSize: 820_000, originalName: "Room plan.pdf" }],
            nextCursor: null,
          },
          "file-read": { address: "https://files.example.com/f2.pdf" },
        },
      })}
      approvalId={WORK_APPROVAL.id}
    />
  );
}
