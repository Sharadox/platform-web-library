// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { TaskTypeView } from "@sharadox/platform-web-library/task-type-view";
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
        <TaskTypeView
          locale="en"
          words={CONFIGURATION_FIXTURE_WORDS}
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

test("each task type with its badges, its Roles and its duration", async () => {
  await draw();
  const installation = card("Installation at the Client's Home");
  expect(within(installation).getByText("Visit")).toBeTruthy();
  expect(within(installation).getByText("Waits for the Delivery Payment")).toBeTruthy();
  expect(within(installation).getByText("Upholsterer, Carpenter · 180 min")).toBeTruthy();
  expect(within(card("Upholstery")).queryByText("Visit")).toBeNull();
});

test("Edit ticks the Roles and sets the duration; Save sends the task types through `configuration-update`", async () => {
  const perform = await draw();
  const sewing = card("Sewing");
  fireEvent.click(within(sewing).getByRole("button", { name: "Edit" }));
  fireEvent.click(within(sewing).getByLabelText("Upholsterer"));
  fireEvent.click(within(sewing).getByLabelText("Carpenter"));
  const duration = within(sewing).getByRole("spinbutton", { name: "Duration" });
  fireEvent.change(duration, { target: { value: "" } });
  fireEvent.blur(duration);
  await act(async () => fireEvent.click(within(sewing).getByRole("button", { name: "Save" })));
  const sent = (perform.mock.calls[0]![1] as WorkConfiguration).taskTypes;
  expect(sent.find((type) => type.identifier === "sewing")).toEqual({
    identifier: "sewing",
    roles: ["carpenter", "sewist"],
    labor: true,
  });
  expect(refresh).toHaveBeenCalled();
});

test("a duration kept, and a refusal said", async () => {
  const perform = await draw(
    testWorkConfiguration(),
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "role-unknown" })),
  );
  const carpentry = card("Carpentry");
  fireEvent.click(within(carpentry).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(carpentry).getByRole("button", { name: "Save" })));
  expect((perform.mock.calls[0]![1] as WorkConfiguration).taskTypes[3]!.durationMinutes).toBe(300);
  // Under the form and as a notification.
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(refresh).not.toHaveBeenCalled();
});

test("read-only, none yet, a task type without Roles or duration, or not for the account", async () => {
  await draw({ ...testWorkConfiguration(), taskTypes: [{ identifier: "cleaning", roles: [] }] }, false);
  expect(screen.getByText("Nothing")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  cleanup();
  // Editable, without a duration: its field starts empty.
  await draw({ ...testWorkConfiguration(), taskTypes: [{ identifier: "cleaning", roles: [] }] });
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  expect((screen.getByRole("spinbutton", { name: "Duration" }) as HTMLInputElement).value).toBe("");
  cleanup();
  await draw({ ...testWorkConfiguration(), taskTypes: [] });
  expect(screen.getByText("No Task Types Yet")).toBeTruthy();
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
  const perform = vi.fn<Perform>(async () => ({ reason: "duration-invalid" }));
  await draw(testWorkConfiguration(), true, perform);
  const installation = card("Installation at the Client's Home");
  fireEvent.click(within(installation).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(installation).getByRole("button", { name: "Save" })));
  const duration = within(installation).getByRole("spinbutton", { name: "Duration" });
  expect(duration.getAttribute("aria-invalid")).toBe("true");
  expectRefusedOn(duration, "The duration must be a whole number of minutes, more than zero.");
  perform.mockImplementation(async () => ({ reason: "role-unknown" }));
  await act(async () => fireEvent.click(within(installation).getByRole("button", { name: "Save" })));
  expect(within(installation).getByRole("spinbutton", { name: "Duration" }).getAttribute("aria-invalid")).toBeNull();
  expectRefusedOn(
    within(installation).getByRole("group", { name: "Roles" }),
    "That Role isn't one of the application's.",
  );
});
