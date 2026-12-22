// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Suspense } from "react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientAdd } from "@sharadox/platform-web-library/client-add";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(cleanup);

type Answer = { result: unknown } | { reason: string };
type Perform = (name: string, input?: unknown) => Promise<Answer>;
const draw = async (allowed: boolean, perform = vi.fn<Perform>(async () => ({ result: { partyId: "x" } }))) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <Suspense>
          <ClientAdd locale="en" allowed={Promise.resolve(allowed)} perform={perform} />
        </Suspense>
      </ToastProvider>,
    ),
  );
  return perform;
};

test("Add opens the party form; Create makes the party through `party-create`, closes and reads the lists again", async () => {
  const perform = await draw(true);
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Vera Santos Interiores" } });
  await act(async () => fireEvent.submit(dialog.querySelector("form")!));
  expect(perform).toHaveBeenCalledWith("party-create", expect.objectContaining({ name: "Vera Santos Interiores" }));
  expect(refresh).toHaveBeenCalled();
  expect(document.querySelector("dialog")!.hasAttribute("data-closing")).toBe(true);
});

test("a refused party keeps the form open with the reason", async () => {
  const perform = await draw(
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "tax-number-taken" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Tecidos" } });
  await act(async () => fireEvent.submit(screen.getByRole("dialog").querySelector("form")!));
  expect(perform).toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
});

test("no Add button for an account that may add none", async () => {
  await draw(false);
  expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
});
