// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { TaskTemplateView } from "@sharadox/platform-web-library/task-template-view";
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
        <TaskTemplateView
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

const SOFA = "Three-Seat Sofa Reupholstery With New Foam and Piping";
const card = (name: string) => screen.getByText(name).closest("li")!;

test("each item type's tasks in order, with what each waits for", async () => {
  const configuration = testWorkConfiguration();
  configuration.itemTypes[1]!.tasks[0]!.after = ["cutting"];
  await draw(configuration);
  expect(within(card("Curtain")).getByText("Waits For: cutting")).toBeTruthy();
  expect(within(card(SOFA)).getByText("Waits For: Carpentry, Sewing")).toBeTruthy();
  expect(within(card(SOFA)).getAllByText("Waits For: Nothing")).toHaveLength(2);
  expect(within(card("Repair")).getByText(/its items need none/)).toBeTruthy();
  expect(within(card("Curtain")).queryByRole("button", { name: "Edit" })).toBeNull();
});

test("the dependency editor: tick what each task waits for, Save sends the item type's tasks", async () => {
  const perform = await draw();
  const sofa = card(SOFA);
  fireEvent.click(within(sofa).getByRole("button", { name: "Edit" }));
  const upholstery = within(sofa).getByRole("group", { name: "Upholstery · Waits For" });
  fireEvent.click(within(upholstery).getByLabelText("Carpentry"));
  const sewing = within(sofa).getByRole("group", { name: "Sewing · Waits For" });
  fireEvent.click(within(sewing).getByLabelText("Carpentry"));
  await act(async () => fireEvent.click(within(sofa).getByRole("button", { name: "Save" })));
  expect((perform.mock.calls[0]![1] as WorkConfiguration).itemTypes[0]!.tasks).toEqual([
    { key: "carpentry", taskType: "carpentry" },
    { key: "sewing", taskType: "sewing", after: ["carpentry"] },
    { key: "upholstery", taskType: "upholstery", after: ["sewing"] },
  ]);
  expect(refresh).toHaveBeenCalled();
});

test("a refused order is said; read-only without the way; none yet; not for the account", async () => {
  await draw(
    testWorkConfiguration(),
    true,
    vi.fn(async (): Promise<Answer> => ({ reason: "template-cycle" })),
  );
  fireEvent.click(within(card(SOFA)).getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(within(card(SOFA)).getByRole("button", { name: "Save" })));
  // Under the form and as a notification.
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(refresh).not.toHaveBeenCalled();
  cleanup();
  await draw(testWorkConfiguration(), false);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  cleanup();
  await draw({ ...testWorkConfiguration(), itemTypes: [] });
  expect(screen.getByText("No Item Types Yet")).toBeTruthy();
  cleanup();
  await draw(null);
  expect(screen.getByRole("note")).toBeTruthy();
});
