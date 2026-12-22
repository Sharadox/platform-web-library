// @vitest-environment happy-dom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobInvoiceSection } from "@sharadox/platform-web-library/job-invoice-section";
import { renderJob } from "../test-fixture/job-render";
import { INVOICES } from "../test-fixture/job-fixture";
import type { InvoiceTableProperties } from "@sharadox/invoice-web-library/invoice-table/type";

let table: InvoiceTableProperties | undefined;
vi.mock("@sharadox/invoice-web-library/invoice-table", () => ({
  InvoiceTable: (properties: InvoiceTableProperties) => {
    table = properties;
    return <p>{properties.caption}</p>;
  },
}));
afterEach(cleanup);

test("composes the job's own invoices (job-invoice-list: one page, all of them), each leading to Finance", async () => {
  const first = Promise.resolve({ items: INVOICES as never[], nextCursor: null });
  await renderJob(<JobInvoiceSection locale="en" invoices={first} />);
  expect(screen.queryByText(/from all their jobs/)).toBeNull();
  expect(screen.getByText("Invoices of This Job")).toBeTruthy();
  expect(table!.invoices).toBe(first);
  await expect(table!.readInvoicePage("next")).resolves.toEqual({ items: [], nextCursor: null });
  expect(table!.invoiceHref(INVOICES[0] as never)).toBe(`/en/finance?invoice=${INVOICES[0]!.id}`);
});
