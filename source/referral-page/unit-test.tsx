// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage, settleTree } from "../test-fixture/page-settle";
import { createRealScreens } from "../test-fixture/real-screen";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { REFERRAL_SECTIONS, ReferralPage } from "@sharadox/platform-web-library/referral-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { CODES, COMMISSIONS, PAYOUTS, REFERRERS } from "@sharadox/platform-web-library/test-fixture/referral-data";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

// The fixture draws the platform's shell, which reads the address.
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/en",
  useRouter: () => ({ refresh, push: () => {}, replace: () => {} }),
}));

afterEach(cleanup);

const results = {
  "referral-code-list": vi.fn(() => ({ items: CODES, nextCursor: null })),
  "commission-list": vi.fn((input: unknown) => ({
    items: COMMISSIONS.filter((commission) => commission.state === (input as { state: string }).state),
    nextCursor: null,
  })),
  "commission-payout-list": { items: PAYOUTS, nextCursor: null },
  "party-list": vi.fn(() => ({
    items: REFERRERS.map(({ value, label }) => ({ id: value, name: label })),
    nextCursor: null,
  })),
};

test("the sections' keys and words, for the side menu", () => {
  expect(REFERRAL_SECTIONS.map((section) => section.key)).toEqual(["code", "commission", "payout"]);
  expect(REFERRAL_SECTIONS[2]!.label.pt).toBe("Pagamentos de Comissões");
});

test("Referrals: codes, commissions earned and not yet, payouts, each through the registry", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ReferralPage
          screen={createFixtureScreen({ results, denied: ["referral:delete"] })}
          currency="EUR"
          today="2026-12-21"
          linkHome="https://luispiresdecor.com/en"
          payoutKinds={["cash", "credit"]}
        />
      </ToastProvider>,
    ),
  );
  for (const title of ["Codes", "Commissions", "Payouts"])
    expect(screen.getByRole("region", { name: title })).toBeTruthy();
  expect(results["party-list"]).toHaveBeenCalledWith({ role: "referrer", limit: 100 });
  expect(results["commission-list"]).toHaveBeenCalledWith({ state: "earned", limit: 100 });
  expect(results["commission-list"]).toHaveBeenCalledWith({ state: "pending", limit: 100 });
  expect(screen.getByText("RUICOSTA", { selector: "*:not(button)" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Add Code" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Delete Payout" })).toBeNull();
  expect(screen.getAllByRole("button", { name: "Mark Paid" }).length).toBeGreaterThan(0);
});

test("the company's defaults for a new code; payouts in both kinds unless told", async () => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ReferralPage
          screen={createFixtureScreen({ results, denied: ["referral:create"] })}
          currency="EUR"
          today="2026-12-21"
          linkHome="https://luispiresdecor.com/en"
          defaults={{ ways: ["coupon"], discount: { basisPoints: 0 }, earning: { basisPoints: 1000 } }}
        />
      </ToastProvider>,
    ),
  );
  expect(screen.queryByRole("button", { name: "Add Code" })).toBeNull();
  expect(screen.getAllByRole("button", { name: "Delete Payout" }).length).toBeGreaterThan(0);
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// On the platform's real registry, for an account with every way but no Party of its own and no staff member (the
// company's owner signed in): its response ends, every promise settled.
test("on the real registry, for an owner without a Party or a staff member, its response ends", async () => {
  const real = await createRealScreens();
  try {
    const tree = ReferralPage({
      screen: await real.screenFor("office"),
      currency: "EUR",
      today: "2026-12-21",
      linkHome: "https://luispiresdecor.com/en",
      payoutKinds: ["cash", "credit"],
    });
    expect(await settleTree(tree)).toEqual({ promises: "settled", stream: "ended" });
  } finally {
    await real.close();
  }
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Add Code's form", async () => {
  await expectTypingKept(<PageFixture />, "Add Code");
});
