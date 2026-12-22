// @vitest-environment happy-dom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobInvoiceSection } from "@sharadox/platform-web-library/job-invoice-section";
import { renderJob } from "../test-fixture/job-render";
import { ANA, INVOICES } from "../test-fixture/job-fixture";
import type { InvoiceTableProperties } from "@sharadox/invoice-web-library/invoice-table/type";

let table: InvoiceTableProperties | undefined;
vi.mock("@sharadox/invoice-web-library/invoice-table", () => ({
  InvoiceTable: (properties: InvoiceTableProperties) => {
    table = properties;
    return <p>{properties.caption}</p>;
  },
}));
afterEach(cleanup);

test("composes the client's invoices, paged through the action, each leading to Finance", async () => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown }>>(async () => ({
    result: { items: [], nextCursor: null },
  }));
  const first = Promise.resolve({ items: INVOICES as never[], nextCursor: "next" });
  await renderJob(
    <JobInvoiceSection locale="en" perform={perform} clientPartyId={Promise.resolve(ANA)} invoices={first} />,
  );
  expect(screen.getByText("Every invoice of this client, from all their jobs.")).toBeTruthy();
  expect(screen.getByText("Invoices of This Client")).toBeTruthy();
  expect(table!.invoices).toBe(first);
  await expect(table!.readInvoicePage("next")).resolves.toEqual({ items: [], nextCursor: null });
  expect(perform).toHaveBeenCalledWith("invoice-list", { customerPartyId: ANA, cursor: "next" });
  expect(table!.invoiceHref(INVOICES[0] as never)).toBe(`/en/finance?invoice=${INVOICES[0]!.id}`);
});
