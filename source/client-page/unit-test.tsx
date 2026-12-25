// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientPage } from "@sharadox/platform-web-library/client-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";
import { testPayment, testPaymentRequest } from "@sharadox/platform-web-library/test-fixture/payment-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(cleanup);

const party = testParty();
const results = {
  "party-read": vi.fn(() => party),
  "job-list": vi.fn(() => ({ items: [], nextCursor: null })),
  "payment-request-list": vi.fn(() => ({ items: [testPaymentRequest()], nextCursor: null })),
  "payment-list": vi.fn(() => ({ items: [testPayment()], nextCursor: null })),
};

const draw = (denied: string[] = [], numberingStyle?: "name" | "code") =>
  act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientPage
          screen={{ ...createFixtureScreen({ results, denied }), ...(numberingStyle ? { numberingStyle } : {}) }}
          partyId={party.id}
          timeZone="Europe/Lisbon"
          currency="EUR"
          now={new Date("2027-01-05T23:30:00Z")}
        />
      </ToastProvider>,
    ),
  );

test("Details, Account, Jobs, Payments and Notes, the party read once, each list of the party", async () => {
  await draw();
  for (const name of ["Details", "Account", "Jobs", "Payments", "Notes"])
    // The page's section first (Payments holds its own Payments sub-section).
    expect(screen.getAllByRole("region", { name })[0]!.id).toBe(name.toLowerCase());
  expect(results["party-read"]).toHaveBeenCalledTimes(1);
  expect(results["job-list"]).toHaveBeenCalledWith({ clientPartyId: party.id });
  expect(results["payment-request-list"]).toHaveBeenCalledWith({ payerPartyId: party.id });
  expect(results["payment-list"]).toHaveBeenCalledWith({ payerPartyId: party.id });
  expect(screen.getByRole("region", { name: "Details" }).textContent).toContain("maria.fernandes@example.com");
  expect(screen.getByRole("button", { name: "Link Account" })).toBeTruthy();
});

test("what the account may not read isn't read; without a way to change the party, no Link", async () => {
  vi.clearAllMocks();
  await draw(["job:read", "payment-request:read", "payment:read", "client:write", "supplier:write", "referral:write"]);
  expect(results["job-list"]).not.toHaveBeenCalled();
  expect(results["payment-list"]).not.toHaveBeenCalled();
  expect(screen.getAllByRole("note")).toHaveLength(3);
  expect(screen.queryByRole("button", { name: "Link Account" })).toBeNull();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Add Note's form", async () => {
  await expectTypingKept(<PageFixture />, "Add Note");
});

test("the payments name their requests by code when the screen's numbering style says so", async () => {
  await draw([], "code");
  expect(screen.getAllByRole("region", { name: "Payments" })[0]!.textContent).toContain(
    `PP ${testPaymentRequest().number}`,
  );
});
