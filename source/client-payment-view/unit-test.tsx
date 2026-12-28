// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientPaymentView } from "@sharadox/platform-web-library/client-payment-view";
import { testPayment, testPaymentRequest } from "@sharadox/platform-web-library/test-fixture/payment-fixture";

afterEach(cleanup);

const draw = (requestsAllowed: boolean, paymentsAllowed: boolean, numberingStyle?: "name" | "code") =>
  act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientPaymentView
          locale="en"
          currency="EUR"
          today="2027-01-05"
          requestsAllowed={Promise.resolve(requestsAllowed)}
          paymentsAllowed={Promise.resolve(paymentsAllowed)}
          requests={Promise.resolve([testPaymentRequest()])}
          payments={Promise.resolve([testPayment()])}
          {...(numberingStyle ? { numberingStyle } : {})}
        />
      </ToastProvider>,
    ),
  );

test("the party's payment requests and the payments received, read-only", async () => {
  await draw(true, true);
  expect(document.body.textContent).toContain("2027/1");
  expect(document.body.textContent).toContain("TRF 2027/0106 Maria Fernandes");
  expect(document.body.textContent).toContain("Payment Request 2027/1: €845.00");
  expect(document.body.textContent).not.toContain("0000000000e1");
  expect(screen.queryByRole("button", { name: /Record|Add Request/ })).toBeNull();
});

test("each part an account may not read says so", async () => {
  await draw(false, false);
  expect(screen.getAllByRole("note")).toHaveLength(2);
});

test("the requests' numbers with their code when the numbering style says so", async () => {
  await draw(true, true, "code");
  expect(document.body.textContent).toContain("PP 2027/1: €845.00");
});

/** Runs `draw` with the process's clock on `zone` (as a server or a browser elsewhere would be), then puts it back. */
async function onClock(zone: string, draw: () => Promise<void>) {
  const before = process.env.TZ;
  process.env.TZ = zone;
  try {
    await draw();
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
}

// Drawn on the server, hydrated in a browser on another clock: each payment's day is on the company's clock.
test("each payment's day is on the company's clock, whatever the process's", async () => {
  await onClock("Asia/Singapore", async () => {
    await act(async () =>
      render(
        <ToastProvider label="Notifications" dismissLabel="Dismiss">
          <ClientPaymentView
            locale="en"
            currency="EUR"
            today="2027-01-05"
            timeZone="Europe/Lisbon"
            requestsAllowed={Promise.resolve(true)}
            paymentsAllowed={Promise.resolve(true)}
            requests={Promise.resolve([testPaymentRequest()])}
            payments={Promise.resolve([testPayment({ receivedAt: new Date("2027-01-05T22:30:00Z") })])}
          />
        </ToastProvider>,
      ),
    );
    expect(screen.getByText(/^5 Jan 2027 · /)).toBeTruthy();
  });
});
