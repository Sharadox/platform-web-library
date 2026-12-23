// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { PaymentRequestCard } from "@sharadox/platform-web-library/payment-request-card";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

afterEach(cleanup);

const euro = (amount: number) => ({ amount, currency: "EUR" });

const REQUEST: PaymentRequest = {
  id: "018f0000-0000-7000-8000-000000000001",
  payerPartyId: "018f0000-0000-7000-8000-000000000002",
  number: "2027-0001",
  amount: euro(60000),
  dueDate: "2027-01-15",
  kind: { type: "percentage", basisPoints: 5000, baseAmount: euro(120000) },
  scheduleStepId: null,
  gates: ["start"],
  state: "sent",
  paid: euro(0),
  refunded: euro(0),
  owed: euro(60000),
  inProgress: false,
  fileId: null,
  createdAt: new Date("2027-01-01T10:00:00Z"),
  sentAt: new Date("2027-01-01T10:00:00Z"),
  canceledAt: null,
  canceledReason: null,
};

const draw = async (element: React.ReactElement) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        {element}
      </ToastProvider>,
    ),
  );
};

test("staff: the request with Cancel Request when the account may cancel, and no Pay", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  await draw(
    <PaymentRequestCard
      locale="en"
      mode="staff"
      request={Promise.resolve(REQUEST)}
      perform={perform}
      allowed={Promise.resolve({ send: true, cancel: true })}
      title="2027-0001 · Maria Fernandes"
    />,
  );
  expect(screen.getByText("2027-0001 · Maria Fernandes")).toBeTruthy();
  expect(screen.getByText("Sent")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Card" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Cancel Request" }));
  fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Doubled." } });
  await act(async () => fireEvent.submit(screen.getByLabelText("Reason").closest("form")!));
  expect(perform).toHaveBeenCalledWith("payment-request-cancel", { paymentRequestId: REQUEST.id, reason: "Doubled." });
});

test("staff: a draft is marked sent through the registry", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  await draw(
    <PaymentRequestCard
      locale="en"
      mode="staff"
      request={{ ...REQUEST, state: "draft" }}
      perform={perform}
      allowed={{ send: true, cancel: false }}
    />,
  );
  expect(screen.queryByRole("button", { name: "Cancel Request" })).toBeNull();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Mark Sent" })));
  expect(perform).toHaveBeenCalledWith("payment-request-send", { paymentRequestId: REQUEST.id });
});

test("staff without ways: no actions at all", async () => {
  await draw(<PaymentRequestCard locale="en" mode="staff" request={REQUEST} perform={vi.fn()} />);
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

test("client: Pay opens the provider's page for the method, coming back to this page", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: { url: "https://checkout.example/1" } }));
  const navigate = vi.fn();
  await draw(
    <PaymentRequestCard
      locale="pt"
      mode="client"
      request={REQUEST}
      perform={perform}
      methods={["mb-way", "card"]}
      navigate={navigate}
    />,
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "MB WAY" })));
  expect(perform).toHaveBeenCalledWith("payment-request-checkout-create", {
    paymentRequestId: REQUEST.id,
    method: "mb-way",
    locale: "pt",
    successUrl: window.location.href,
    cancelUrl: window.location.href,
  });
  expect(navigate).toHaveBeenCalledWith("https://checkout.example/1");
});

test("client: card unless told, and a refusal in words, the page kept", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "authentication" }));
  const navigate = vi.fn();
  await draw(
    <PaymentRequestCard
      locale="en"
      mode="client"
      request={REQUEST}
      perform={perform}
      returnAddress="https://platform.example/en/work/1024"
      navigate={navigate}
    />,
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Card" })));
  expect(perform).toHaveBeenCalledWith(
    "payment-request-checkout-create",
    expect.objectContaining({ method: "card", successUrl: "https://platform.example/en/work/1024" }),
  );
  expect(navigate).not.toHaveBeenCalled();
  expect(screen.getByText("Please confirm it's you first, then try again.")).toBeTruthy();
});

test("without prices: the state, due day and gates, and no amount at all (never €0.00)", async () => {
  const hidden: ShownPaymentRequest = {
    ...REQUEST,
    amount: null,
    paid: null,
    owed: null,
    kind: { type: "percentage", basisPoints: 5000, baseAmount: null },
  };
  await draw(<PaymentRequestCard locale="en" mode="staff" request={Promise.resolve(hidden)} perform={vi.fn()} />);
  expect(screen.getByText("Payment Request 2027-0001")).toBeTruthy();
  expect(screen.getByText("Sent")).toBeTruthy();
  expect(screen.getByText("Unblocks the Start")).toBeTruthy();
  expect(screen.getByText("Due By")).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/€|Amount|Still to Pay/);
});

test("without prices, a request in progress says so, and one without gates shows none", async () => {
  await draw(
    <PaymentRequestCard
      locale="en"
      mode="client"
      request={{
        ...REQUEST,
        amount: null,
        paid: null,
        owed: null,
        kind: { type: "fixed" },
        gates: ["delivery"],
        inProgress: true,
      }}
      perform={vi.fn()}
      title="Deposit"
    />,
  );
  expect(screen.getByText("Payment in Progress")).toBeTruthy();
  expect(screen.getByText("Deposit")).toBeTruthy();
  expect(screen.getByText("Unblocks the Delivery")).toBeTruthy();
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

test("client: its title, and the provider's page opened in this window unless told", async () => {
  const assign = vi.fn();
  vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, assign } as Location);
  const perform = vi.fn<PlatformPerform>(async () => ({ result: { url: "https://checkout.example/2" } }));
  await draw(
    <PaymentRequestCard locale="en" mode="client" request={REQUEST} perform={perform} title="Deposit · Job 1024" />,
  );
  expect(screen.getByText("Deposit · Job 1024")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Card" })));
  expect(assign).toHaveBeenCalledWith("https://checkout.example/2");
  vi.restoreAllMocks();
});

test("without a request yet: the card's skeletons and no actions, waiting on nothing", async () => {
  const perform = vi.fn<PlatformPerform>();
  await draw(<PaymentRequestCard locale="en" mode="staff" perform={perform} title="2027-0001 · Maria" />);
  expect(screen.getByText("2027-0001 · Maria")).toBeTruthy();
  expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
  expect(screen.queryByRole("button")).toBeNull();
});
