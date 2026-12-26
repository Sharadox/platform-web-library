// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PaymentLedger } from "@sharadox/platform-web-library/payment-ledger";
import {
  OVERDUE_REQUEST,
  PARTY_NAMES,
  PAYMENTS,
  SENT_REQUEST,
} from "@sharadox/platform-web-library/test-fixture/finance-data";
import type { PaymentSectionProperties } from "@sharadox/payment-web-library/payment-section/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));

const shown: PaymentSectionProperties[] = [];
vi.mock("@sharadox/payment-web-library/payment-section", () => ({
  PaymentSection: (properties: PaymentSectionProperties) => {
    shown.push(properties);
    return <p>{properties.requests === undefined ? "Waiting" : "Payments"}</p>;
  },
}));

afterEach(() => {
  cleanup();
  navigation.refresh.mockClear();
  shown.length = 0;
});

const euro = (amount: number) => ({ amount, currency: "EUR" });

const draw = async (perform: PlatformPerform, allowed = { record: true, refund: true }) => {
  await act(async () =>
    render(
      <PaymentLedger
        locale="en"
        currency="EUR"
        perform={perform}
        payments={Promise.resolve(PAYMENTS)}
        requests={Promise.resolve([OVERDUE_REQUEST, SENT_REQUEST])}
        names={Promise.resolve({ ...PARTY_NAMES, [SENT_REQUEST.payerPartyId]: "" })}
        allowed={Promise.resolve(allowed)}
      />,
    ),
  );
  return shown.at(-1)!;
};

test("the ledger: the payments, the open requests named by number and payer, Record and Refund", async () => {
  const section = await draw(vi.fn());
  expect(screen.getByText("Payments")).toBeTruthy();
  expect(section.currency).toBe("EUR");
  expect(await section.payments).toEqual(PAYMENTS);
  expect(section.requests).toEqual([
    {
      id: OVERDUE_REQUEST.id,
      label: `2026/41 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`,
      payerPartyId: OVERDUE_REQUEST.payerPartyId,
    },
    { id: SENT_REQUEST.id, label: "2026/47", payerPartyId: SENT_REQUEST.payerPartyId },
  ]);
  // Every payer of an open request, once, named (one without a name by its request's number).
  expect(section.payers).toEqual([
    { partyId: OVERDUE_REQUEST.payerPartyId, name: PARTY_NAMES[OVERDUE_REQUEST.payerPartyId] },
    { partyId: SENT_REQUEST.payerPartyId, name: "2026/47" },
  ]);
  expect(section.onRecord).toBeTypeOf("function");
  expect(section.onRefund).toBeTypeOf("function");
});

test("while the data is on its way: the section without actions", async () => {
  await act(async () =>
    render(
      <PaymentLedger
        locale="en"
        currency="EUR"
        perform={vi.fn()}
        payments={new Promise(() => {})}
        requests={new Promise(() => {})}
        names={Promise.resolve({})}
        allowed={Promise.resolve({ record: true, refund: true })}
      />,
    ),
  );
  expect(screen.getByText("Waiting")).toBeTruthy();
  expect(shown.at(-1)!.onRecord).toBeUndefined();
});

test("a payment recorded on a request is the payer's chosen", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const section = await draw(perform);
  const record = { amount: euro(5000), method: "cash" as const, reference: "Cash at the shop" };
  expect(
    await section.onRecord!({ ...record, payerPartyId: SENT_REQUEST.payerPartyId, paymentRequestId: SENT_REQUEST.id }),
  ).toBeNull();
  expect(perform).toHaveBeenCalledWith("payment-record", {
    payerPartyId: SENT_REQUEST.payerPartyId,
    amount: euro(5000),
    method: "cash",
    reference: "Cash at the shop",
    paymentRequestIds: [SENT_REQUEST.id],
  });
});

test("a request no longer open, which a payment is placed on, is named by number and payer but never offered", async () => {
  const paid = {
    ...OVERDUE_REQUEST,
    id: "01940000-0000-7000-8000-00000000c0aa",
    number: "2026/50",
    state: "paid" as const,
  };
  await act(async () =>
    render(
      <PaymentLedger
        locale="en"
        currency="EUR"
        perform={vi.fn()}
        payments={Promise.resolve(PAYMENTS)}
        requests={Promise.resolve([SENT_REQUEST])}
        placed={Promise.resolve([paid, SENT_REQUEST])}
        names={Promise.resolve(PARTY_NAMES)}
        allowed={Promise.resolve({ record: true, refund: true })}
      />,
    ),
  );
  const section = shown.at(-1)!;
  const named = section.requests!.find((request) => request.id === paid.id)!;
  expect(named.label).toBe(`2026/50 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`);
  // Record Payment offers the chosen payer's requests (and those without one): this one belongs to no payer offered.
  expect(section.payers!.some((payer) => payer.partyId === named.payerPartyId)).toBe(false);
  expect(named.payerPartyId).toBeDefined();
  expect(section.requests!.filter((request) => request.id === SENT_REQUEST.id)).toHaveLength(1);
});

test("the payments are read again once one is recorded or refunded, never after a refusal", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const section = await draw(perform);
  const record = { amount: euro(5000), method: "cash" as const, reference: "Cash" };
  await section.onRecord!({ ...record, payerPartyId: SENT_REQUEST.payerPartyId });
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
  await section.onRefund!(PAYMENTS[1]!, { amount: euro(1000), reason: "Returned." });
  expect(navigation.refresh).toHaveBeenCalledTimes(2);
  perform.mockResolvedValue({ reason: "amount-invalid" });
  await section.onRecord!({ ...record, payerPartyId: SENT_REQUEST.payerPartyId });
  expect(navigation.refresh).toHaveBeenCalledTimes(2);
});

test("Oldest Open First places it on the chosen payer's open requests, the one due first first", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const later = { ...OVERDUE_REQUEST, id: "01940000-0000-7000-8000-00000000c0ff", dueDate: "2026-12-20" };
  await act(async () =>
    render(
      <PaymentLedger
        locale="en"
        currency="EUR"
        perform={perform}
        payments={Promise.resolve(PAYMENTS)}
        requests={Promise.resolve([later, SENT_REQUEST, OVERDUE_REQUEST])}
        names={Promise.resolve(PARTY_NAMES)}
        allowed={Promise.resolve({ record: true, refund: true })}
      />,
    ),
  );
  const section = shown.at(-1)!;
  const payerPartyId = OVERDUE_REQUEST.payerPartyId;
  expect(await section.onRecord!({ payerPartyId, amount: euro(5000), method: "bank-transfer", reference: "T" })).toBe(
    null,
  );
  expect(perform).toHaveBeenCalledWith("payment-record", {
    payerPartyId,
    amount: euro(5000),
    method: "bank-transfer",
    reference: "T",
    paymentRequestIds: [OVERDUE_REQUEST.id, later.id],
  });
});

test("a payment refused gives the section its reason, and one without a payer is refused before asking", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "amount-invalid" }));
  const section = await draw(perform);
  expect(
    await section.onRecord!({
      payerPartyId: SENT_REQUEST.payerPartyId,
      amount: euro(0),
      method: "cash",
      reference: "",
    }),
  ).toEqual({ reason: "amount-invalid" });
  perform.mockClear();
  expect(await section.onRecord!({ amount: euro(5000), method: "cash", reference: "" })).toEqual({
    reason: "Choose who paid.",
  });
  expect(perform).not.toHaveBeenCalled();
});

test("a refund that needs a fresh Authentication asks to confirm it's you, then tries again", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "authentication" }));
  const section = await draw(perform);
  let refunded!: Promise<unknown>;
  await act(async () => {
    refunded = section.onRefund!(PAYMENTS[1]!, { amount: euro(1000), reason: "Returned." });
  });
  const dialog = screen.getByRole("dialog", { name: "Confirm It's You" });
  // The account site's own page lists every Authentication Method, in a new tab, and comes back here.
  const confirm = within(dialog).getByRole("link", { name: /Confirm It's You/ });
  expect(confirm.getAttribute("href")).toBe(
    `http://localhost:3000/en/authentication?confirm&return=${encodeURIComponent(window.location.href)}`,
  );
  expect(confirm.getAttribute("target")).toBe("_blank");
  perform.mockResolvedValueOnce({ result: null });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Try Again" })));
  expect(await refunded).toBeNull();
  expect(perform).toHaveBeenCalledTimes(2);
  expect(perform).toHaveBeenLastCalledWith("payment-refund", {
    paymentId: PAYMENTS[1]!.id,
    amount: euro(1000),
    reason: "Returned.",
  });
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
});

test("a refund whose confirmation is canceled says so in words", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "authentication" }));
  const section = await draw(perform);
  let refunded!: Promise<unknown>;
  await act(async () => {
    refunded = section.onRefund!(PAYMENTS[1]!, { amount: euro(1000), reason: "Returned." });
  });
  await act(async () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" })));
  expect(await refunded).toEqual({ reason: "Please confirm it's you first, then try again." });
  expect(perform).toHaveBeenCalledTimes(1);
  // Closed by its own Close button, the same.
  await act(async () => {
    refunded = section.onRefund!(PAYMENTS[1]!, { amount: euro(1000), reason: "Returned." });
  });
  await act(async () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" })));
  expect(await refunded).toEqual({ reason: "Please confirm it's you first, then try again." });
});

test("without the ways: no Record, no Refund", async () => {
  const section = await draw(vi.fn(), { record: false, refund: false });
  expect(section.onRecord).toBeUndefined();
  expect(section.onRefund).toBeUndefined();
});

// The payments' days are written on the company's clock, the same on the server and in the browser (else hydration
// fails): the ledger hands the section its time zone, while its data streams in too.
test("the section gets the company's time zone, before and once the data is in", async () => {
  await act(async () =>
    render(
      <PaymentLedger
        locale="en"
        currency="EUR"
        timeZone="Europe/Lisbon"
        perform={vi.fn()}
        payments={Promise.resolve(PAYMENTS)}
        requests={Promise.resolve([OVERDUE_REQUEST, SENT_REQUEST])}
        names={Promise.resolve(PARTY_NAMES)}
        allowed={Promise.resolve({ record: true, refund: true })}
      />,
    ),
  );
  expect(shown.length).toBeGreaterThan(1);
  expect(shown.map((section) => section.timeZone)).toEqual(shown.map(() => "Europe/Lisbon"));
});
