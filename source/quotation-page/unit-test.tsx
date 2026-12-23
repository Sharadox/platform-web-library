// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { QuotationPage } from "@sharadox/platform-web-library/quotation-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_QUOTATION } from "../test-fixture/work-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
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
