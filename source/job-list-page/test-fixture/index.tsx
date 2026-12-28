import { JobListPage } from "@sharadox/platform-web-library/job-list-page";
import { createJobScreen } from "../../test-fixture/job-fixture";

const screen = createJobScreen({ wait: 300 });

/** The job list of a manager: every stage with Luis Pires Decor-like jobs, long titles that wrap. */
export default function JobListPageFixture() {
  return <JobListPage screen={screen} />;
}
