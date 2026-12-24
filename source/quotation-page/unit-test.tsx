// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { QuotationPage } from "@sharadox/platform-web-library/quotation-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_QUOTATION } from "../test-fixture/work-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));
afterEach(cleanup);

const draw = async (read: unknown, extra: { signInHref?: string; termsHref?: string } = {}) =>
  act(async () =>
    render(
      <QuotationPage
        screen={createFixtureScreen({ results: { "quotation-read": read } })}
        quotationId={WORK_QUOTATION.id}
        {...extra}
      />,
    ),
  );

test("the client's quotation, with Accept and Decline", async () => {
  await draw(
    (input: unknown) => {
      expect(input).toEqual({ quotationId: WORK_QUOTATION.id });
      return WORK_QUOTATION;
    },
    { termsHref: "/en/terms" },
  );
  expect(screen.getByRole("region", { name: "Quotation" })).toBeTruthy();
  expect(screen.getByRole("button", { name: /Accept/ })).toBeTruthy();
});

test("a visitor by the email's link is asked to sign in, coming back", async () => {
  await draw(() => Promise.reject(Object.assign(new Error("access"), { reason: "access" })), {
    signInHref: "/en/sign-in?return=%2Fen%2Fquotation%2F1",
  });
  expect(screen.getByRole("link", { name: /Sign In/ }).getAttribute("href")).toBe(
    "/en/sign-in?return=%2Fen%2Fquotation%2F1",
  );
  expect(screen.queryByRole("button", { name: /Accept/ })).toBeNull();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("a sent quotation shows the code applied to its job (`job-referral-code-read`), not an empty field", async () => {
  const code = vi.fn(() => ({ code: "RUI2027", discount: { basisPoints: 500 } }));
  await act(async () =>
    render(
      <QuotationPage
        screen={createFixtureScreen({
          results: { "quotation-read": { ...WORK_QUOTATION, state: "sent" }, "job-referral-code-read": code },
        })}
        quotationId={WORK_QUOTATION.id}
      />,
    ),
  );
  expect(code).toHaveBeenCalledWith({ jobId: WORK_QUOTATION.jobId });
  expect(screen.getByText("RUI2027")).toBeTruthy();
  expect(screen.queryByRole("textbox", { name: "Referral Code" })).toBeNull();
  cleanup();
  // Accepted: no coupon, so no code is read.
  code.mockClear();
  await draw({ ...WORK_QUOTATION, state: "accepted" });
  expect(code).not.toHaveBeenCalled();
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in its fields", async () => {
  await expectTypingKept(<PageFixture />);
});

test("the screen's numbering style names the quotation by its code when it says so", async () => {
  await act(async () =>
    render(
      <QuotationPage
        screen={{ ...createFixtureScreen({ results: { "quotation-read": WORK_QUOTATION } }), numberingStyle: "code" }}
        quotationId={WORK_QUOTATION.id}
      />,
    ),
  );
  expect(screen.getByRole("heading", { name: `OR ${WORK_QUOTATION.number}` })).toBeTruthy();
});
