// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PayoutLedger } from "@sharadox/platform-web-library/payout-ledger";
import { PAYOUTS, REFERRERS } from "@sharadox/platform-web-library/test-fixture/referral-data";
import type { CommissionPayoutSectionProperties } from "@sharadox/referral-web-library/commission-payout-section/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const shown: CommissionPayoutSectionProperties[] = [];
vi.mock("@sharadox/referral-web-library/commission-payout-section", () => ({
  CommissionPayoutSection: (properties: CommissionPayoutSectionProperties) => {
    shown.push(properties);
    return <p>Payouts</p>;
  },
}));

afterEach(() => {
  cleanup();
  shown.length = 0;
});

const draw = async (perform?: PlatformPerform, more: Partial<React.ComponentProps<typeof PayoutLedger>> = {}) => {
  await act(async () =>
    render(
      <PayoutLedger
        locale="en"
        payouts={Promise.resolve(PAYOUTS)}
        referrers={Promise.resolve(REFERRERS)}
        allowed={Promise.resolve({ write: true, delete: true })}
        {...(perform ? { perform } : {})}
        {...more}
      />,
    ),
  );
  return shown.at(-1)!;
};

test("the payouts with their referrers, documents opening as PDFs, Mark Paid and Delete Payout", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const section = await draw(perform);
  expect(screen.getByText("Payouts")).toBeTruthy();
  expect(await section.payouts).toEqual(PAYOUTS);
  expect(section.referrerName!(PAYOUTS[0]!)).toBe("Rui Costa");
  expect(section.referrerName!({ ...PAYOUTS[0]!, referrerPartyId: "gone" })).toBe("");
  expect(section.documentAddress!(PAYOUTS[0]!)).toBe(`/file/${PAYOUTS[0]!.document!.fileId}.pdf`);
  expect(section.documentAddress!(PAYOUTS[1]!)).toBeUndefined();
  expect(await section.onPay!(PAYOUTS[0]!)).toBeNull();
  expect(perform).toHaveBeenCalledWith("commission-payout-pay", { commissionPayoutId: PAYOUTS[0]!.id });
  await section.onDelete!(PAYOUTS[0]!);
  expect(perform).toHaveBeenCalledWith("commission-payout-delete", { commissionPayoutId: PAYOUTS[0]!.id });
});

test("a referrer's own: their payouts and documents, no actions", async () => {
  const section = await draw(undefined, { referrers: undefined, allowed: undefined });
  expect(section.referrerName).toBeUndefined();
  expect(section.onPay).toBeUndefined();
  expect(section.onDelete).toBeUndefined();
  expect(section.documentAddress).toBeTypeOf("function");
});

test("only the ways the account has", async () => {
  const section = await draw(vi.fn(), { allowed: Promise.resolve({ write: false, delete: true }) });
  expect(section.onPay).toBeUndefined();
  expect(section.onDelete).toBeTypeOf("function");
});

test("while the data is on its way: the section's skeleton", async () => {
  await draw(vi.fn(), { referrers: new Promise(() => {}) });
  expect(screen.getByText("Payouts")).toBeTruthy();
});
