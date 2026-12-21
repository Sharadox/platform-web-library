import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { TimerBar } from "@sharadox/platform-web-library/timer-bar";

const STARTED = new Date("2027-01-04T09:00:00Z");
/** A fixed moment: 1 hour, 42 minutes and 13 seconds in, so the picture never changes. */
const now = () => STARTED.getTime() + 6_133_000;

/** A running timer on a long-named item. */
export default function TimerBarFixture() {
  return (
    <TimerBar
      locale="en"
      perform={createFixtureScreen().perform}
      jobHref="/en/job/"
      now={now}
      timer={Promise.resolve({
        staffMemberId: "staff-nilson",
        taskId: "task-upholstery",
        jobId: "job-1",
        startedAt: STARTED,
        task: "Upholstery",
        item: "Three-seat sofa reupholstered in natural Belgian linen with contrast piping",
        job: "LPD-2027-0012",
      })}
    />
  );
}
