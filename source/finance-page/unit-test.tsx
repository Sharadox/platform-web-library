// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
  RECORDED_DRAFT_INVOICE,
  SENT_REQUEST,
} from "@sharadox/platform-web-library/test-fixture/finance-data";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

// The fixture draws the platform's shell, which reads the address; Record Payment refreshes the page.
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/en",
  useRouter: () => ({ refresh }),
}));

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
  expect(
    screen.getAllByText(`Payment Request 2026/41 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`).length,
  ).toBeGreaterThan(0);
  expect(may).toHaveBeenCalledWith("payment", "delete");
  expect(screen.queryByRole("button", { name: "Refund" })).toBeNull();
  expect(screen.getByRole("button", { name: "Download SAF-T" })).toBeTruthy();
});

test("a payment placed on a request already paid names it by number and payer, as the open ones", async () => {
  const paid = { ...SENT_REQUEST, id: "018f0000-0000-7000-8000-00000000b0aa", number: "2026/30", state: "paid" };
  const placed = {
    ...PAYMENTS[0]!,
    id: "018f0000-0000-7000-8000-00000000c0aa",
    payerPartyId: paid.payerPartyId,
    allocations: [
      { ...PAYMENTS[0]!.allocations[0]!, id: "018f0000-0000-7000-8000-00000000c1aa", paymentRequestId: paid.id },
    ],
  };
  const read = vi.fn(() => paid);
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinancePage
          screen={createFixtureScreen({
            results: {
              ...results,
              "payment-list": { items: [placed, ...PAYMENTS], nextCursor: null },
              "payment-request-read": read,
            },
          })}
          currency="EUR"
          today="2026-12-21"
        />
      </ToastProvider>,
    ),
  );
  expect(screen.getByText(new RegExp(`^2026/30 · ${PARTY_NAMES[paid.payerPartyId]}: `))).toBeTruthy();
  // Only the requests no longer open are read.
  expect(read).toHaveBeenCalledTimes(1);
  expect(read).toHaveBeenCalledWith({ paymentRequestId: paid.id });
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
  expect(screen.getByText(`Payment Request 2026/41 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`)).toBeTruthy();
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

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("Record Payment refused on the page: the row goes back and an error notification says why", async () => {
  const fixture = createFixtureScreen({
    results: {
      ...results,
      "invoice-list": (input: unknown) => ({
        items: (input as { states?: string[] }).states ? [RECORDED_DRAFT_INVOICE] : INVOICES,
        nextCursor: null,
      }),
    },
  });
  const perform = vi.fn(async () => ({ reason: "payment-request-canceled" }));
  fixture.perform = perform;
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinancePage screen={fixture} currency="EUR" today="2026-12-21" />
      </ToastProvider>,
    ),
  );
  // A draft made elsewhere offers Record in To Invoice.
  expect(
    within(screen.getByRole("region", { name: "To Invoice" })).getByRole("button", { name: "Record Invoice-Receipt" }),
  ).toBeTruthy();
  const received = screen.getByRole("region", { name: "Received" });
  const rows = () => within(received).queryAllByRole("listitem").length;
  const before = rows();
  await act(async () => fireEvent.click(within(received).getByRole("button", { name: "Record Payment" })));
  fireEvent.change(within(received).getByRole("textbox", { name: "Amount" }), { target: { value: "50" } });
  fireEvent.change(within(received).getByRole("textbox", { name: "Reference" }), { target: { value: "Cash" } });
  await act(async () => {
    fireEvent.click(within(received).getByRole("button", { name: "Save" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  expect(perform).toHaveBeenCalledWith(
    "payment-record",
    expect.objectContaining({ payerPartyId: OVERDUE_REQUEST.payerPartyId, reference: "Cash" }),
  );
  expect(screen.getAllByText("That request is canceled.").length).toBeGreaterThan(0);
  expect(rows()).toBe(before);
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Record Payment's form", async () => {
  await expectTypingKept(<PageFixture />, "Record Payment");
});

test("Owed names each request by its code when the screen's numbering style says so", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <FinancePage
          screen={{ ...createFixtureScreen({ results }), numberingStyle: "code" }}
          currency="EUR"
          today="2026-12-21"
        />
      </ToastProvider>,
    ),
  );
  expect(screen.getByText(`PP 2026/41 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`)).toBeTruthy();
});

/** Runs `draw` with the process's clock on `zone` (as a server or a browser elsewhere would be), then puts it back. */
async function onClock(zone: string, draw: () => Promise<void>) {
  const before = process.env.TZ;
  process.env.TZ = zone;
  try {
    await draw();
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
}

// The page is drawn on the server, then hydrated in a browser on another clock: a payment's day written on either's
// own clock differs near midnight (React's hydration error #418), so Received writes it on the company's.
test("Received writes each payment's day on the company's clock, whatever the process's", async () => {
  const late = { ...PAYMENTS[0]!, receivedAt: new Date("2026-12-18T22:30:00Z") };
  await onClock("Asia/Singapore", async () => {
    await act(async () =>
      render(
        <ToastProvider label="Notifications" dismissLabel="Dismiss">
          <FinancePage
            screen={createFixtureScreen({
              results: { ...results, "payment-list": { items: [late], nextCursor: null } },
            })}
            currency="EUR"
            today="2026-12-21"
            timeZone="Europe/Lisbon"
          />
        </ToastProvider>,
      ),
    );
    const received = screen.getByRole("region", { name: "Received" });
    expect(within(received).getByText(/^18 Dec 2026 · /)).toBeTruthy();
  });
});
