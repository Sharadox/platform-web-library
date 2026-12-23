import { DraftInvoiceRecord } from "@sharadox/platform-web-library/draft-invoice-record";
import { PARTY_NAMES, RECORDED_DRAFT_INVOICE } from "@sharadox/platform-web-library/test-fixture/finance-data";

/** To Invoice's draft made elsewhere, waiting for its document: Record opens the form in a dialog. */
export default function DraftInvoiceRecordFixture() {
  return (
    <DraftInvoiceRecord
      locale="en"
      perform={async () => ({ result: null })}
      currency="EUR"
      today="2026-12-21"
      invoices={Promise.resolve({ items: [RECORDED_DRAFT_INVOICE], nextCursor: null })}
      names={Promise.resolve(PARTY_NAMES)}
      allowed={Promise.resolve(true)}
    />
  );
}
