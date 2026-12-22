// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CommissionLedger } from "@sharadox/platform-web-library/commission-ledger";
import { ANA, COMMISSIONS, REFERRERS } from "@sharadox/platform-web-library/test-fixture/referral-data";
import type { CommissionSectionProperties } from "@sharadox/referral-web-library/commission-section/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const shown: CommissionSectionProperties[] = [];
vi.mock("@sharadox/referral-web-library/commission-section", () => ({
  CommissionSection: (properties: CommissionSectionProperties) => {
    shown.push(properties);
    return <p>Commissions</p>;
  },
}));

afterEach(() => {
  cleanup();
  shown.length = 0;
});

const draw = async (perform: PlatformPerform, more: Partial<React.ComponentProps<typeof CommissionLedger>> = {}) => {
  await act(async () =>
    render(
      <CommissionLedger
        locale="en"
        perform={perform}
        commissions={Promise.resolve(COMMISSIONS)}
        referrers={Promise.resolve(REFERRERS)}
        allowed={Promise.resolve({ payout: true, cancel: true })}
        payoutKinds={["cash", "credit"]}
        {...more}
      />,
    ),
  );
  return shown.at(-1)!;
};

test("the commissions with their referrers' names, paid out together for their referrer", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const section = await draw(perform);
  expect(screen.getByText("Commissions")).toBeTruthy();
  expect(section.payoutKinds).toEqual(["cash", "credit"]);
  expect(section.referrerName!(COMMISSIONS[2]!)).toBe(REFERRERS[1]!.label);
  expect(section.referrerName!({ ...COMMISSIONS[2]!, referrerPartyId: "gone" })).toBe("");
  expect(await section.onPayoutCreate!([COMMISSIONS[2]!.id], "credit")).toBeNull();
  expect(perform).toHaveBeenCalledWith("commission-payout-create", {
    referrerPartyId: ANA,
    commissionIds: [COMMISSIONS[2]!.id],
    kind: "credit",
  });
});

test("a payout of nothing known is refused before asking", async () => {
  const perform = vi.fn<PlatformPerform>();
  const section = await draw(perform);
  expect(await section.onPayoutCreate!(["gone"], "cash")).toEqual({ reason: "commission-missing" });
  expect(perform).not.toHaveBeenCalled();
});

test("Cancel Commission with its reason", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "authentication" }));
  const section = await draw(perform);
  expect(await section.onCancel!(COMMISSIONS[0]!, "The job was canceled.")).toEqual({
    reason: "Please confirm it's you first, then try again.",
  });
  expect(perform).toHaveBeenCalledWith("commission-cancel", {
    commissionId: COMMISSIONS[0]!.id,
    reason: "The job was canceled.",
  });
});

test("a referrer's own: no names, no actions", async () => {
  const section = await draw(vi.fn(), { referrers: undefined, allowed: undefined, perform: undefined });
  expect(section.referrerName).toBeUndefined();
  expect(section.onPayoutCreate).toBeUndefined();
  expect(section.onCancel).toBeUndefined();
});

test("while the data is on its way: the section's skeleton", async () => {
  await draw(vi.fn(), { commissions: new Promise(() => {}), referrers: new Promise(() => {}) });
  expect(screen.getByText("Commissions")).toBeTruthy();
});
