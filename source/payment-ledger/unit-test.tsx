// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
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

const shown: PaymentSectionProperties[] = [];
vi.mock("@sharadox/payment-web-library/payment-section", () => ({
  PaymentSection: (properties: PaymentSectionProperties) => {
    shown.push(properties);
    return <p>{properties.requests === undefined ? "Waiting" : "Payments"}</p>;
  },
}));

afterEach(() => {
  cleanup();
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
    { id: OVERDUE_REQUEST.id, label: `2026-0041 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}` },
    { id: SENT_REQUEST.id, label: "2026-0047" },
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

test("a payment recorded on a request is that request's payer's", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const section = await draw(perform);
  const record = { amount: euro(5000), method: "cash" as const, reference: "Cash at the shop" };
  expect(await section.onRecord!({ ...record, paymentRequestId: SENT_REQUEST.id })).toBeNull();
  expect(perform).toHaveBeenCalledWith("payment-record", {
    payerPartyId: SENT_REQUEST.payerPartyId,
    amount: euro(5000),
    method: "cash",
    reference: "Cash at the shop",
    paymentRequestIds: [SENT_REQUEST.id],
  });
});

test("a payment without a request is refused before asking: whose it is must be known", async () => {
  const perform = vi.fn<PlatformPerform>();
  const section = await draw(perform);
  expect(await section.onRecord!({ amount: euro(5000), method: "cash", reference: "" })).toEqual({
    reason: "Choose the request it pays.",
  });
  expect(perform).not.toHaveBeenCalled();
});

test("a refund that needs a fresh Authentication says so in words", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "authentication" }));
  const section = await draw(perform);
  expect(await section.onRefund!(PAYMENTS[1]!, { amount: euro(1000), reason: "Returned." })).toEqual({
    reason: "Please confirm it's you first, then try again.",
  });
  expect(perform).toHaveBeenCalledWith("payment-refund", {
    paymentId: PAYMENTS[1]!.id,
    amount: euro(1000),
    reason: "Returned.",
  });
});

test("without the ways: no Record, no Refund", async () => {
  const section = await draw(vi.fn(), { record: false, refund: false });
  expect(section.onRecord).toBeUndefined();
  expect(section.onRefund).toBeUndefined();
});
