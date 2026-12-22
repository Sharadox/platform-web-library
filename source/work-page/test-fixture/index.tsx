import { WorkPage } from "@sharadox/platform-web-library/work-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WORK_APPROVALS, WORK_JOBS, WORK_QUOTATIONS, WORK_REQUESTS } from "../../test-fixture/work-fixture";

const page = <Item,>(items: readonly Item[]) => ({ items, nextCursor: null });

/** Maria Fernandes's Your Work: a payment overdue, a quotation and a fabric to answer, two jobs on, two past. */
export default function WorkPageFixture() {
  return (
    <WorkPage
      screen={createFixtureScreen({
        results: {
          "job-list": page(WORK_JOBS),
          "quotation-list": page(WORK_QUOTATIONS),
          "payment-request-list": page(WORK_REQUESTS),
          "approval-list": (input: unknown) =>
            page((input as { jobId: string }).jobId === WORK_JOBS[0]!.id ? WORK_APPROVALS : []),
        },
      })}
    />
  );
}
