// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientDetailView } from "@sharadox/platform-web-library/client-detail-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(cleanup);

test("the party's details, saved through `party-update`, then read again in place", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientDetailView locale="en" party={Promise.resolve(testParty())} perform={perform} />
      </ToastProvider>,
    ),
  );
  expect(screen.getByText("Maria Fernandes")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("party-update", expect.objectContaining({ partyId: testParty().id }));
  expect(refresh).toHaveBeenCalled();
});

test("a refused change isn't read again", async () => {
  refresh.mockClear();
  const perform = vi.fn(async () => ({ reason: "tax-number-taken" }));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientDetailView locale="en" party={Promise.resolve(testParty())} perform={perform} />
      </ToastProvider>,
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(refresh).not.toHaveBeenCalled();
});
