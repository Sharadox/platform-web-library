// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { inSection, sectionHead } from "../test-fixture/section-frame";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { TaxRateView } from "@sharadox/platform-web-library/tax-rate-view";
import {
  CONFIGURATION_FIXTURE_WORDS,
  testWorkConfiguration,
} from "@sharadox/platform-web-library/test-fixture/configuration-fixture";
import type { WorkConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => refresh.mockClear());
afterEach(cleanup);

type Answer = { result: unknown } | { reason: string };
type Perform = (name: string, input?: unknown) => Promise<Answer>;
const draw = async (
  configuration: WorkConfiguration | null = testWorkConfiguration(),
  writable = true,
  perform = vi.fn<Perform>(async () => ({ result: { kept: [] } })),
) => {
  await act(async () => {
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        {inSection(
          <TaxRateView
            locale="en"
            words={CONFIGURATION_FIXTURE_WORDS}
            configuration={Promise.resolve(configuration)}
            writable={Promise.resolve(writable)}
            perform={perform}
          />,
        )}
      </ToastProvider>,
    );
  });
  return perform;
};

const card = (name: string) => screen.getByText(name).closest("li")!;
const typeRate = (within_: ReturnType<typeof within>, value: string) => {
  const field = within_.getByRole("spinbutton", { name: "Rate" });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

test("each rate with its percentage, the default marked; Edit, then Save sends the rates", async () => {
  const perform = await draw();
  expect(within(card("Standard")).getByText("23%")).toBeTruthy();
  expect(within(card("Standard")).getByText("Default")).toBeTruthy();
  expect(within(card("Reduced")).queryByText("Default")).toBeNull();
  fireEvent.click(within(card("Reduced")).getByRole("button", { name: "Edit" }));
  typeRate(within(card("Reduced")), "13");
  await act(async () => fireEvent.click(within(card("Reduced")).getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("configuration-update", {
    taxRates: [
      { identifier: "standard-23", basisPoints: 2300 },
      { identifier: "reduced-6", basisPoints: 1300 },
    ],
  });
  expect(refresh).toHaveBeenCalled();
});

test("Add Tax Rate checks the identifier, then adds it", async () => {
  const perform = await draw();
  fireEvent.click(screen.getByRole("button", { name: "Add Tax Rate" }));
  const identifier = screen.getByLabelText("Identifier");
  const save = () => act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  fireEvent.change(identifier, { target: { value: "Intermediate 13" } });
  await save();
  // Under the form and as a notification.
  expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
    "Use lowercase letters, digits and hyphens.",
    "Use lowercase letters, digits and hyphens.",
  ]);
  fireEvent.change(identifier, { target: { value: "standard-23" } });
  await save();
  // Under the form, and as a notification after the first one's.
  expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
    "That identifier is taken.",
    "Use lowercase letters, digits and hyphens.",
    "That identifier is taken.",
  ]);
  fireEvent.change(identifier, { target: { value: "intermediate-13" } });
  await save();
  expect(perform).toHaveBeenCalledTimes(1);
  expect((perform.mock.calls[0]![1] as WorkConfiguration).taxRates.at(-1)).toEqual({
    identifier: "intermediate-13",
    basisPoints: 0,
  });
});

test("read-only without the way; none yet; not for the account; a refusal said", async () => {
  await draw(testWorkConfiguration(), false);
  expect(screen.queryByRole("button", { name: /Edit|Add Tax Rate/ })).toBeNull();
  cleanup();
  await draw({ ...testWorkConfiguration(), taxRates: [] });
  expect(screen.getByText("No Tax Rates Yet")).toBeTruthy();
  cleanup();
  await draw(null);
  expect(screen.getByRole("note")).toBeTruthy();
  cleanup();
  await draw(
    testWorkConfiguration(),
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "tax-rate-used" })),
  );
  fireEvent.click(within(card("Standard")).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(card("Standard")).getByRole("button", { name: "Save" })));
  // Under the form and as a notification.
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(refresh).not.toHaveBeenCalled();
});

/** The refusal shown on its field only (once in the form) and as a notification. */
const expectRefusedOn = (field: HTMLElement, words: string) => {
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(within(field.closest("form")!).getAllByText(words)).toHaveLength(1);
  const notifications = within(screen.getByRole("region", { name: "Notifications" }));
  expect(notifications.getAllByText(words)).toHaveLength(1);
};

test("each refusal shows on its field, once, and as a notification", async () => {
  await draw(
    testWorkConfiguration(),
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "tax-rate-invalid" })),
  );
  fireEvent.click(within(card("Reduced")).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(card("Reduced")).getByRole("button", { name: "Save" })));
  expectRefusedOn(
    within(card("Reduced")).getByRole("spinbutton", { name: "Rate" }),
    "That tax rate isn't valid: check its percentage.",
  );
  cleanup();
  await draw();
  fireEvent.click(screen.getByRole("button", { name: "Add Tax Rate" }));
  fireEvent.change(screen.getByLabelText("Identifier"), { target: { value: "standard-23" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expectRefusedOn(screen.getByLabelText("Identifier"), "That identifier is taken.");
});

test("Delete takes a rate away at once, with a loader, and puts it back with the refusal in words when refused", async () => {
  let answer: Answer = { reason: "tax-rate-in-use" };
  let finish: () => void = () => {};
  const perform = vi.fn<Perform>(
    (name) =>
      new Promise((resolve) => (finish = () => resolve(name === "tax-rate-delete" ? answer : { result: null }))),
  );
  await draw(testWorkConfiguration(), true, perform);
  // The default rate is never offered for deletion.
  expect(within(card("Standard")).queryByRole("button", { name: "Delete" })).toBeNull();
  // Delete sits beside Edit, one group of actions on the card (never one in the head and one in the body).
  const remove = within(card("Reduced")).getByRole("button", { name: "Delete" });
  const edit = within(card("Reduced")).getByRole("button", { name: "Edit" });
  expect(remove.parentElement).toBe(edit.parentElement);
  await act(async () => fireEvent.click(within(card("Reduced")).getByRole("button", { name: "Delete" })));
  expect(perform).toHaveBeenCalledWith("tax-rate-delete", { identifier: "reduced-6" });
  expect(card("Reduced").getAttribute("aria-busy")).toBe("true");
  await act(async () => finish());
  const words =
    "This tax rate is in use (it is the default, or an item type or an item has it), so it can't be deleted.";
  expect(within(screen.getByRole("region", { name: "Notifications" })).getByText(words)).toBeTruthy();
  expect(card("Reduced").getAttribute("aria-busy")).toBeNull();
  expect(refresh).not.toHaveBeenCalled();
  answer = { result: null };
  await act(async () => fireEvent.click(within(card("Reduced")).getByRole("button", { name: "Delete" })));
  await act(async () => finish());
  expect(screen.queryByText("Reduced")).toBeNull();
  expect(within(screen.getByRole("region", { name: "Notifications" })).getByText("Deleted.")).toBeTruthy();
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("without the way, no Delete", async () => {
  await draw(testWorkConfiguration(), false);
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

test("Add Tax Rate is a button in its page section's heading row; its form opens under the heading only once pressed", async () => {
  await draw();
  const add = screen.getByRole("button", { name: "Add Tax Rate" });
  expect(sectionHead().contains(add)).toBe(true);
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  fireEvent.click(add);
  expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  expect(sectionHead().contains(screen.getByRole("button", { name: "Save" }))).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.getByRole("button", { name: "Add Tax Rate" })).toBeTruthy();
});
