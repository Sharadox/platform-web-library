// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { OwedRequestList } from "@sharadox/platform-web-library/owed-request-list";
import { OVERDUE_REQUEST, PARTY_NAMES, SENT_REQUEST } from "@sharadox/platform-web-library/test-fixture/finance-data";

afterEach(cleanup);

const draw = async (element: React.ReactElement) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        {element}
      </ToastProvider>,
    ),
  );
};

test("each request owed on its card, named by its number and payer, with the ways the account has", async () => {
  await draw(
    <OwedRequestList
      locale="en"
      perform={vi.fn()}
      requests={Promise.resolve([OVERDUE_REQUEST, SENT_REQUEST])}
      names={Promise.resolve(PARTY_NAMES)}
      allowed={Promise.resolve({ send: false, cancel: true })}
    />,
  );
  expect(screen.getByText(`Payment Request 2026-0041 · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`)).toBeTruthy();
  expect(screen.getByText("Payment Request 2026-0047 · Rui Costa")).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Cancel Request" })).toHaveLength(2);
});

test("a payer without a name: the request's number alone, with its code when the numbering style says so", async () => {
  await draw(
    <OwedRequestList
      locale="en"
      perform={vi.fn()}
      requests={Promise.resolve([SENT_REQUEST])}
      names={Promise.resolve({})}
      allowed={Promise.resolve({ send: false, cancel: false })}
      numberingStyle="code"
    />,
  );
  expect(screen.getByText("PP 2026-0047")).toBeTruthy();
});

test("nothing owed says so", async () => {
  await draw(
    <OwedRequestList
      locale="pt"
      perform={vi.fn()}
      requests={Promise.resolve([])}
      names={Promise.resolve({})}
      allowed={Promise.resolve({ send: false, cancel: false })}
    />,
  );
  expect(screen.getByText("Nada em Dívida")).toBeTruthy();
});
