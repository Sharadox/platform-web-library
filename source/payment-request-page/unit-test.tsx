// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PaymentRequestPage } from "@sharadox/platform-web-library/payment-request-page";
import { createFixtureScreen } from "../test-fixture/screen-fixture";
import { WORK_REQUESTS } from "../test-fixture/work-fixture";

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
