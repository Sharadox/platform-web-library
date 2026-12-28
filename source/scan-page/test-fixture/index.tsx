import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { ScanPage } from "@sharadox/platform-web-library/scan-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

/** The scanner before the camera starts: what to scan, Start Camera and Type the Code. */
export default function ScanPageFixture() {
  return (
    <PlatformShell locale="en" areas={platformAreas({ locale: "en", allowed: ["feed", "scan", "stock"] })}>
      <ScanPage screen={createFixtureScreen()} />
    </PlatformShell>
  );
}
