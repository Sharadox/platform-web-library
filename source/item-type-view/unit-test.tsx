// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ItemTypeView } from "@sharadox/platform-web-library/item-type-view";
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
        <ItemTypeView
          locale="en"
          words={CONFIGURATION_FIXTURE_WORDS}
          currency="EUR"
          configuration={Promise.resolve(configuration)}
          writable={Promise.resolve(writable)}
          perform={perform}
        />
      </ToastProvider>,
    );
  });
  return perform;
};

const card = (name: string) => screen.getByText(name).closest("li")!;

test("each item type with its unit, right of withdrawal, base price and tax rate", async () => {
  await draw();
  expect(within(card("Curtain")).getByText(/Per Meter · Excluded \(Made to Measure\)/)).toBeTruthy();
  expect(within(card("Curtain")).getByText("€45.00 · Standard (23%)")).toBeTruthy();
  expect(within(card("Repair")).getByText("Priced by Hand · Standard (23%)")).toBeTruthy();
});

test("Edit, then Save sends the item types with this one's new base price and tax rate", async () => {
  const perform = await draw();
  const curtain = card("Curtain");
  fireEvent.click(within(curtain).getByRole("button", { name: "Edit" }));
  fireEvent.change(within(curtain).getByLabelText("Base Price"), { target: { value: "52.50" } });
  fireEvent.blur(within(curtain).getByLabelText("Base Price"));
  await act(async () => fireEvent.click(within(curtain).getByRole("button", { name: "Save" })));
  const [name, input] = perform.mock.calls[0]!;
  expect(name).toBe("configuration-update");
  const sent = (input as WorkConfiguration).itemTypes;
  expect(sent.find((type) => type.identifier === "curtain")).toEqual({
    identifier: "curtain",
    withdrawal: "excluded-personalized",
    tasks: [{ key: "sewing", taskType: "sewing" }],
    unit: "meter",
    basePrice: { amount: 5250, currency: "EUR" },
    taxRate: "standard-23",
  });
  expect(sent).toHaveLength(3);
  expect(refresh).toHaveBeenCalled();
});

test("an emptied price makes it priced by hand; a refusal is said", async () => {
  const perform = await draw(
    testWorkConfiguration(),
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "authentication" })),
  );
  const sofa = card("Three-Seat Sofa Reupholstery With New Foam and Piping");
  fireEvent.click(within(sofa).getByRole("button", { name: "Edit" }));
  fireEvent.change(within(sofa).getByLabelText("Base Price"), { target: { value: "" } });
  await act(async () => fireEvent.click(within(sofa).getByRole("button", { name: "Save" })));
  const sent = (perform.mock.calls[0]![1] as WorkConfiguration).itemTypes[0]!;
  expect(sent.basePrice).toBeUndefined();
  // Under the form and as a notification.
  expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
    "Please confirm it's you first, then try again.",
    "Please confirm it's you first, then try again.",
  ]);
  expect(refresh).not.toHaveBeenCalled();
});

test("read-only without `configuration:write`, and a hidden price is drawn as nothing and not editable", async () => {
  const hidden = testWorkConfiguration();
  (hidden.itemTypes[1] as { basePrice: unknown }).basePrice = null;
  delete hidden.itemTypes[2]!.unit;
  hidden.itemTypes[2]!.taxRate = "missing";
  await draw(hidden, true);
  expect(within(card("Curtain")).getByText("Standard (23%)")).toBeTruthy();
  expect(within(card("Curtain")).queryByRole("button", { name: "Edit" })).toBeNull();
  expect(within(card("Repair")).getByText(/Per Piece/)).toBeTruthy();
  cleanup();
  await draw(testWorkConfiguration(), false);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
});

test("an item type without a unit or a tax rate, in a company without a default one, keeps none", async () => {
  const configuration = testWorkConfiguration();
  delete configuration.defaultTaxRate;
  delete configuration.itemTypes[2]!.unit;
  const perform = await draw(configuration);
  fireEvent.click(within(card("Repair")).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(card("Repair")).getByRole("button", { name: "Save" })));
  expect((perform.mock.calls[0]![1] as WorkConfiguration).itemTypes[2]).toEqual({
    identifier: "repair",
    withdrawal: "service",
    tasks: [],
  });
});

test("none yet, or not for the account", async () => {
  await draw({ ...testWorkConfiguration(), itemTypes: [] });
  expect(screen.getByText("No Item Types Yet")).toBeTruthy();
  cleanup();
  await draw(null);
  expect(screen.getByRole("note")).toBeTruthy();
});

/**
 * The refusal shown on its field only (once in the form, with the field, never under the form) and as a notification.
 */
const expectRefusedOn = (field: HTMLElement, words: string) => {
  const form = field.closest("form")!;
  const shown = within(form).getAllByText(words);
  expect(shown).toHaveLength(1);
  expect(shown[0]!.parentElement).not.toBe(form);
  expect(field.compareDocumentPosition(shown[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const notifications = within(screen.getByRole("region", { name: "Notifications" }));
  expect(notifications.getAllByText(words)).toHaveLength(1);
};

test("each refusal shows on its field, once, and as a notification", async () => {
  const perform = vi.fn<Perform>(async () => ({ reason: "price-invalid" }));
  await draw(testWorkConfiguration(), true, perform);
  const curtain = card("Curtain");
  fireEvent.click(within(curtain).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(curtain).getByRole("button", { name: "Save" })));
  const price = within(curtain).getByLabelText("Base Price");
  expect(price.getAttribute("aria-invalid")).toBe("true");
  expectRefusedOn(price, "That price isn't valid: type an amount, like 12.50.");
  perform.mockImplementation(async () => ({ reason: "tax-rate-unknown" }));
  await act(async () => fireEvent.click(within(curtain).getByRole("button", { name: "Save" })));
  expect(within(curtain).getByLabelText("Base Price").getAttribute("aria-invalid")).toBeNull();
  expectRefusedOn(within(curtain).getAllByText("Tax Rate").at(-1)!, "That tax rate isn't one of the company's.");
});
