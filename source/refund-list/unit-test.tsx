// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { RefundList } from "@sharadox/platform-web-library/refund-list";
import { PARTY_NAMES, PAYMENTS } from "@sharadox/platform-web-library/test-fixture/finance-data";

afterEach(cleanup);

test("every refund and dispute on its own card, the latest first, with its payer, amount, payment and reason", async () => {
  await act(async () =>
    render(<RefundList locale="en" payments={Promise.resolve(PAYMENTS)} names={Promise.resolve(PARTY_NAMES)} />),
  );
  const titles = screen.getAllByRole("heading").map((heading) => heading.textContent);
  expect(titles).toEqual([
    `Dispute · ${PARTY_NAMES[PAYMENTS[1]!.payerPartyId]}`,
    `Refund · ${PARTY_NAMES[PAYMENTS[1]!.payerPartyId]}`,
  ]);
  expect(screen.getByText("Refunded")).toBeTruthy();
  expect(screen.getByText("Open")).toBeTruthy();
  expect(screen.getByText("€120.00")).toBeTruthy();
  expect(screen.getByText("€300.00")).toBeTruthy();
  expect(screen.getAllByText("€1,520.00 · Card · 2 Dec 2026")).toHaveLength(2);
  expect(screen.getByText(PAYMENTS[1]!.refunds[0]!.reason)).toBeTruthy();
});

test("a won and a lost dispute, an unnamed payer, in Portuguese", async () => {
  const payment = PAYMENTS[1]!;
  const disputes = [
    { ...payment.disputes[0]!, id: "won", state: "won" as const },
    { ...payment.disputes[0]!, id: "lost", state: "lost" as const },
  ];
  await act(async () =>
    render(
      <RefundList
        locale="pt"
        payments={Promise.resolve([{ ...payment, refunds: [], disputes }])}
        names={Promise.resolve({})}
      />,
    ),
  );
  expect(screen.getAllByText("Contestação")).toHaveLength(2);
  expect(screen.getByText("Ganha")).toBeTruthy();
  expect(screen.getByText("Perdida")).toBeTruthy();
});

test("none says so", async () => {
  await act(async () =>
    render(<RefundList locale="en" payments={Promise.resolve([PAYMENTS[0]!])} names={Promise.resolve({})} />),
  );
  expect(screen.getByText("No Refunds or Disputes")).toBeTruthy();
});

test("while the payments are on their way: a card with skeletons", async () => {
  await act(async () =>
    render(<RefundList locale="en" payments={new Promise(() => {})} names={Promise.resolve({})} />),
  );
  expect(screen.getByRole("status", { name: "Loading…" })).toBeTruthy();
});
