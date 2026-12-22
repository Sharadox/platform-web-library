// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { FINANCE_SECTIONS, FinancePage } from "@sharadox/platform-web-library/finance-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import {
  DRAFT_INVOICES,
  INVOICES,
  OVERDUE_REQUEST,
  PARTLY_PAID_REQUEST,
  PARTY_NAMES,
  PAYMENTS,
  SENT_REQUEST,
} from "@sharadox/platform-web-library/test-fixture/finance-data";

afterEach(cleanup);

const BY_STATE: Record<string, unknown[]> = {
  overdue: [OVERDUE_REQUEST],
  "partly-paid": [PARTLY_PAID_REQUEST],
  sent: [SENT_REQUEST],
};

const results = {
  "payment-request-list": vi.fn((input: unknown) => ({
    items: BY_STATE[(input as { state: string }).state],
    nextCursor: null,
  })),
  "payment-list": { items: PAYMENTS, nextCursor: null },
  "invoice-list": vi.fn((input: unknown) => ({
    items: (input as { states?: string[] }).states ? DRAFT_INVOICES : INVOICES,
    nextCursor: null,
  })),
  "party-read": (input: unknown) => ({ name: PARTY_NAMES[(input as { partyId: string }).partyId] }),
};

test("the sections' keys and words, for the side menu", () => {
  expect(FINANCE_SECTIONS.map((section) => section.key)).toEqual([
    "owed",
    "received",
    "to-invoice",
    "invoice",
    "refund",
    "export",
  ]);
  expect(FINANCE_SECTIONS[4]!.label.pt).toBe("Reembolsos e Contestações");
});

test("Finance: every section in its place, each reading through the registry", async () => {
  const fixture = createFixtureScreen({ results, denied: ["payment:delete"] });
  const may = vi.spyOn(fixture, "may");
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinancePage screen={fixture} currency="EUR" today="2026-12-21" />
      </ToastProvider>,
    ),
  );
  for (const title of ["Owed", "Received", "To Invoice", "Invoices", "Refunds and Disputes", "Exports"])
    expect(screen.getByRole("region", { name: title })).toBeTruthy();
  expect(results["payment-request-list"]).toHaveBeenCalledWith({ state: "overdue", limit: 100 });
  expect(results["invoice-list"]).toHaveBeenCalledWith({ states: ["draft"], limit: 100 });
  expect(results["invoice-list"]).toHaveBeenCalledWith({ limit: 25 });
  expect(screen.getAllByText(`2026-0041 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`).length).toBeGreaterThan(0);
  expect(may).toHaveBeenCalledWith("payment", "delete");
  expect(screen.queryByRole("button", { name: "Refund" })).toBeNull();
  expect(screen.getByRole("button", { name: "Download SAF-T" })).toBeTruthy();
});

test("a part the account can't read says so in its place, the rest stays", async () => {
  const { "payment-list": _refused, ...readable } = results;
  void _refused;
  vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinancePage screen={createFixtureScreen({ results: readable })} currency="EUR" today="2026-12-21" />
      </ToastProvider>,
    ),
  );
  expect(screen.getAllByText("This part couldn't be loaded. Please refresh the page.").length).toBeGreaterThan(0);
  expect(screen.getByText(`2026-0041 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`)).toBeTruthy();
});

test("the requests refused: Owed says so, the payments still show with their payers", async () => {
  const { "payment-request-list": _refused, ...readable } = results;
  void _refused;
  vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinancePage screen={createFixtureScreen({ results: readable })} currency="EUR" today="2026-12-21" />
      </ToastProvider>,
    ),
  );
  expect(screen.getAllByText("This part couldn't be loaded. Please refresh the page.").length).toBeGreaterThan(0);
  expect(screen.getAllByText(`Refund · ${PARTY_NAMES[PAYMENTS[1]!.payerPartyId]}`)).toHaveLength(1);
});
