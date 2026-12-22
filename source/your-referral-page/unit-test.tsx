// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { YOUR_REFERRAL_SECTIONS, YourReferralPage } from "@sharadox/platform-web-library/your-referral-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { PARTY } from "@sharadox/platform-web-library/test-fixture/finance-data";
import { CODES, COMMISSIONS, PAYOUTS, SUMMARY } from "@sharadox/platform-web-library/test-fixture/referral-data";

afterEach(cleanup);

const results = {
  "referral-code-list": vi.fn(() => ({ items: CODES.slice(0, 1), nextCursor: null })),
  "referrer-summary-read": vi.fn(() => SUMMARY),
  "commission-list": vi.fn(() => ({ items: COMMISSIONS.slice(0, 2), nextCursor: null })),
  "commission-payout-list": vi.fn(() => ({ items: PAYOUTS.slice(0, 1), nextCursor: null })),
};

test("the sections' keys and words, for the side menu", () => {
  expect(YOUR_REFERRAL_SECTIONS.map((section) => section.key)).toEqual(["code", "commission", "payout"]);
});

test("Your Referrals: the referrer's own codes, totals, commissions and payouts, without staff actions", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <YourReferralPage
          screen={createFixtureScreen({ results, locale: "pt" })}
          referrerPartyId={PARTY.rui}
          linkHome="https://luispiresdecor.com/pt"
        />
      </ToastProvider>,
    ),
  );
  for (const title of ["O Seu Código", "As Suas Comissões", "Os Seus Pagamentos"])
    expect(screen.getByRole("region", { name: title })).toBeTruthy();
  const own = { referrerPartyId: PARTY.rui, limit: 100 };
  expect(results["referral-code-list"]).toHaveBeenCalledWith(own);
  expect(results["referrer-summary-read"]).toHaveBeenCalledWith({ referrerPartyId: PARTY.rui });
  expect(results["commission-list"]).toHaveBeenCalledWith(own);
  expect(results["commission-payout-list"]).toHaveBeenCalledWith(own);
  expect(screen.queryByRole("button", { name: "Marcar como Pago" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Cancelar Comissão" })).toBeNull();
});
