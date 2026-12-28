// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { InvoiceLedger } from "@sharadox/platform-web-library/invoice-ledger";
import { DRAFT_INVOICES, INVOICES, PARTY_NAMES } from "@sharadox/platform-web-library/test-fixture/finance-data";
import type { InvoiceTableProperties } from "@sharadox/invoice-web-library/invoice-table/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const shown: InvoiceTableProperties[] = [];
vi.mock("@sharadox/invoice-web-library/invoice-table", () => ({
  InvoiceTable: (properties: InvoiceTableProperties) => {
    shown.push(properties);
    return <p>Table</p>;
  },
}));

afterEach(() => {
  cleanup();
  shown.length = 0;
});

const page = (items = INVOICES, nextCursor: string | null = "next") => Promise.resolve({ items, nextCursor });

test("the documents in invoice-web-library's table, each client named, each linked to its PDF", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: { items: DRAFT_INVOICES, nextCursor: null } }));
  await act(async () =>
    render(
      <InvoiceLedger
        locale="en"
        perform={perform}
        invoices={page()}
        filter={{ kinds: ["invoice"] }}
        names={Promise.resolve(PARTY_NAMES)}
        caption="Invoices"
      />,
    ),
  );
  const table = shown.at(-1)!;
  expect(screen.getByText("Table")).toBeTruthy();
  expect(table.caption).toBe("Invoices");
  expect(table.customerName!(INVOICES[0]!)).toBe("Maria Fernandes");
  expect(table.customerName!({ ...INVOICES[0]!, customerPartyId: "unknown" })).toBe("");
  expect(table.invoiceHref(INVOICES[0]!)).toBe(`/file/${INVOICES[0]!.fileId}.pdf`);
  expect(table.invoiceHref(DRAFT_INVOICES[0]!)).toBe("#invoice");
  expect(await table.readInvoicePage("next")).toEqual({ items: DRAFT_INVOICES, nextCursor: null });
  expect(perform).toHaveBeenCalledWith("invoice-list", { kinds: ["invoice"], cursor: "next" });
});

test("a next page refused fails the read, so the table says it couldn't load more", async () => {
  await act(async () =>
    render(
      <InvoiceLedger
        locale="en"
        perform={async () => ({ reason: "action" })}
        invoices={page()}
        filter={{}}
        names={Promise.resolve({})}
      />,
    ),
  );
  await expect(shown.at(-1)!.readInvoicePage("next")).rejects.toThrow("action");
});

test("an empty list with its own words says so instead of the table", async () => {
  await act(async () =>
    render(
      <InvoiceLedger
        locale="en"
        perform={vi.fn()}
        invoices={page([], null)}
        filter={{ states: ["draft"] }}
        names={Promise.resolve({})}
        empty={{ title: "Nothing Waiting", text: "Every document has been issued." }}
      />,
    ),
  );
  expect(screen.getByText("Nothing Waiting")).toBeTruthy();
  expect(screen.queryByText("Table")).toBeNull();
});

test("while the documents are on their way: the table's own skeleton", async () => {
  await act(async () =>
    render(
      <InvoiceLedger
        locale="en"
        perform={vi.fn()}
        invoices={new Promise(() => {})}
        filter={{}}
        names={new Promise(() => {})}
        empty={{ title: "Nothing Waiting", text: "" }}
      />,
    ),
  );
  expect(screen.getByText("Table")).toBeTruthy();
});
