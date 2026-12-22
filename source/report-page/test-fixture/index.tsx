import { platformAreas, PLATFORM_AREAS } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { REPORT_SECTIONS, ReportPage } from "@sharadox/platform-web-library/report-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { PROFITS } from "@sharadox/platform-web-library/test-fixture/report-data";

const screen = createFixtureScreen({
  results: {
    "job-list": { items: PROFITS.map((profit) => ({ id: profit.jobId })), nextCursor: null },
    "report-profit-read": (input: unknown) =>
      PROFITS.find((profit) => profit.jobId === (input as { jobId: string }).jobId),
  },
});

/** A manager's Reports page in January 2027: a profitable sofa, and chairs with costs still missing. */
export default function ReportPageFixture() {
  const areas = platformAreas({
    locale: "en",
    allowed: PLATFORM_AREAS.map((area) => area.key).filter((key) => key !== "work" && key !== "yourReferral"),
    sections: { report: REPORT_SECTIONS.map(({ key, label }) => ({ key, label: label.en })) },
  });
  return (
    <PlatformShell locale="en" areas={areas}>
      <ReportPage screen={screen} currency="EUR" today="2027-01-04" />
    </PlatformShell>
  );
}
