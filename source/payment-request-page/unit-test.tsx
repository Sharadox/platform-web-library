// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PaymentRequestPage } from "@sharadox/platform-web-library/payment-request-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_REQUESTS } from "../test-fixture/work-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }) }));

afterEach(cleanup);

const request = WORK_REQUESTS[1]!;
const draw = async (read: unknown, extra: { signInHref?: string; methods?: ("card" | "mb-way")[] } = {}) =>
  act(async () =>
    render(
      <PaymentRequestPage
        screen={createFixtureScreen({ results: { "payment-request-read": read } })}
        paymentRequestId={request.id}
        {...extra}
      />,
    ),
  );

test("the request with what is owed and Pay per method", async () => {
  await draw(
    (input: unknown) => {
      expect(input).toEqual({ paymentRequestId: request.id });
      return request;
    },
    { methods: ["card", "mb-way"] },
  );
  expect(screen.getByRole("region", { name: "Payment" })).toBeTruthy();
  expect(screen.getAllByRole("button").some((button) => /MB WAY/.test(button.textContent ?? ""))).toBe(true);
});

test("someone else's request says it isn't on the account", async () => {
  await draw(() => Promise.reject(Object.assign(new Error("scope"), { reason: "scope" })), {
    signInHref: "/en/sign-in",
  });
  expect(screen.getByRole("heading", { name: "This Isn't on Your Account" })).toBeTruthy();
});

test("without methods, card", async () => {
  await draw(request);
  expect(screen.getAllByRole("button").length).toBeGreaterThan(0);
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});
