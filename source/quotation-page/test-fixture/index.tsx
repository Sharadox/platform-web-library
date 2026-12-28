import { QuotationPage } from "@sharadox/platform-web-library/quotation-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WORK_QUOTATION } from "../../test-fixture/work-fixture";

/** The dining chairs' quotation, sent and waiting for Maria's answer. */
export default function QuotationPageFixture() {
  return (
    <QuotationPage
      screen={createFixtureScreen({ results: { "quotation-read": WORK_QUOTATION } })}
      quotationId={WORK_QUOTATION.id}
    />
  );
}
