// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { YOUR_REFERRAL_SECTIONS, YourReferralPage } from "@sharadox/platform-web-library/your-referral-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { PARTY } from "@sharadox/platform-web-library/test-fixture/finance-data";
import { CODES, COMMISSIONS, PAYOUTS, SUMMARY } from "@sharadox/platform-web-library/test-fixture/referral-data";
import { expectPageFollow } from "../test-fixture/page-follow-expect";

const refresh = vi.hoisted(() => vi.fn());
// The fixture draws the platform's shell, which reads the address.
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/en",
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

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

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});
