import { FinanceExport } from "@sharadox/platform-web-library/finance-export";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

const { perform } = createFixtureScreen();

/** The accountant's exports in December 2026, every one allowed. */
export default function FinanceExportFixture() {
  return (
    <FinanceExport
      locale="en"
      perform={perform}
      today="2026-12-21"
      allowed={Promise.resolve({ saft: true, documents: true, payments: true })}
    />
  );
}
