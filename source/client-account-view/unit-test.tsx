// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientAccountView } from "@sharadox/platform-web-library/client-account-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => refresh.mockClear());
afterEach(cleanup);

const ACCOUNT = "0193f0a0-0000-7000-8000-0000000000d1";

const draw = async (
  party = testParty(),
  writable = true,
  perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: null } | { reason: string }>>(async () => ({
    result: null,
  })),
) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientAccountView
          locale="en"
          party={Promise.resolve(party)}
          writable={Promise.resolve(writable)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  return perform;
};

test("a party without an Account can be linked to one by its ID, through `party-link`", async () => {
  const perform = await draw();
  expect(screen.getByText("Not Linked")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Link Account" }));
  fireEvent.change(screen.getByLabelText("Account ID"), { target: { value: ` ${ACCOUNT} ` } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Link" })));
  expect(perform).toHaveBeenCalledWith("party-link", { partyId: testParty().id, accountId: ACCOUNT });
  expect(refresh).toHaveBeenCalled();
});

test("an ID that isn't one, or a refusal, is said in the form", async () => {
  const perform = await draw(
    testParty(),
    true,
    vi.fn(async () => ({ reason: "account-taken" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Link Account" }));
  fireEvent.change(screen.getByLabelText("Account ID"), { target: { value: "rita" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Link" })));
  expect(screen.getAllByText("That isn't an Account ID.")).toHaveLength(2);
  expect(perform).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Account ID"), { target: { value: ACCOUNT } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Link" })));
  expect(screen.getAllByText("That Account is linked to another party.")).toHaveLength(2);
  expect(refresh).not.toHaveBeenCalled();
});

test("a linked party can be unlinked through `party-unlink`", async () => {
  const perform = await draw(testParty({ accountId: ACCOUNT }));
  expect(screen.queryByRole("button", { name: "Link Account" })).toBeNull();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Unlink" })));
  expect(perform).toHaveBeenCalledWith("party-unlink", { partyId: testParty().id });
  expect(refresh).toHaveBeenCalled();
});

test("a refused unlink isn't read again", async () => {
  await draw(
    testParty({ accountId: ACCOUNT }),
    true,
    vi.fn(async () => ({ reason: "authorization" })),
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Unlink" })));
  expect(refresh).not.toHaveBeenCalled();
});

test("read-only for an account that may not change the party", async () => {
  await draw(testParty(), false);
  expect(screen.queryByRole("button", { name: "Link Account" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Unlink" })).toBeNull();
});

/** The refusal shown on its field only (once in the form) and as a notification. */
const expectRefusedOn = (field: HTMLElement, words: string) => {
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(within(field.closest("form")!).getAllByText(words)).toHaveLength(1);
  const notifications = within(screen.getByRole("region", { name: "Notifications" }));
  expect(notifications.getAllByText(words)).toHaveLength(1);
};

test("each refusal shows on the Account ID field, once, and as a notification", async () => {
  await draw(
    testParty(),
    true,
    vi.fn(async () => ({ reason: "account-taken" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Link Account" }));
  fireEvent.change(screen.getByLabelText("Account ID"), { target: { value: "rita" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Link" })));
  expectRefusedOn(screen.getByLabelText("Account ID"), "That isn't an Account ID.");
  fireEvent.change(screen.getByLabelText("Account ID"), { target: { value: ACCOUNT } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Link" })));
  expectRefusedOn(screen.getByLabelText("Account ID"), "That Account is linked to another party.");
});
