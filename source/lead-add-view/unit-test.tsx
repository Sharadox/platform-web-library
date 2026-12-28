// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Suspense } from "react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { LeadAddView } from "@sharadox/platform-web-library/lead-add-view";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(cleanup);

const draw = (
  allowed: boolean,
  perform: (name: string, input?: unknown) => Promise<{ result: null } | { reason: string }>,
) =>
  act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <Suspense>
          <LeadAddView locale="en" allowed={Promise.resolve(allowed)} perform={perform} />
        </Suspense>
      </ToastProvider>,
    ),
  );

test("Add Lead makes a lead by hand through `lead-create`, then reads the page again", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  await draw(true, perform);
  fireEvent.click(screen.getByRole("button", { name: "Add Lead" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Message"), { target: { value: "Telefonou a pedir cortinas." } });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("lead-create", {
    source: "manual",
    messageText: "Telefonou a pedir cortinas.",
    itemTypeIds: [],
  });
  expect(refresh).toHaveBeenCalled();
});

test("a refusal isn't read again; no Add Lead without `lead:create`", async () => {
  refresh.mockClear();
  await draw(
    true,
    vi.fn(async () => ({ reason: "authorization" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Add Lead" }));
  fireEvent.change(within(screen.getByRole("dialog")).getByLabelText("Message"), { target: { value: "Olá" } });
  await act(async () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" })));
  expect(refresh).not.toHaveBeenCalled();
  cleanup();
  await draw(false, vi.fn());
  expect(screen.queryByRole("button", { name: "Add Lead" })).toBeNull();
});
