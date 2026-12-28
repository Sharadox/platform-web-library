import { JobPage } from "@sharadox/platform-web-library/job-page";
import { createJobScreen, JOB } from "../../test-fixture/job-fixture";

const screen = createJobScreen({ wait: 300 });

/** A manager's view of a job in progress: three items, tasks, two quotations, approvals, payments, invoices and time. */
export default function JobPageFixture() {
  return <JobPage screen={screen} jobId={JOB} currency="EUR" validityDays={30} timeZone="Europe/Lisbon" />;
}
