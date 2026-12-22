// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ItemDetail } from "@sharadox/platform-web-library/item-detail";
import { renderJob } from "../test-fixture/job-render";
import { ITEMS, JOB, SOFA, TASKS, WORDS } from "../test-fixture/job-fixture";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});

const open = async (write = true) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown }>>(async () => ({
    result: null,
  }));
  await renderJob(
    <ItemDetail
      locale="en"
      perform={perform}
      job={Promise.resolve({ id: JOB, number: "2027-0012" })}
      item={Promise.resolve(ITEMS[0] as never)}
      tasks={Promise.resolve(TASKS as never)}
      words={WORDS}
      mayWrite={Promise.resolve(write)}
    />,
  );
  return perform;
};

test("the item as the page's heading under its job, with its type, quantity and state", async () => {
  await open();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ITEMS[0]!.description);
  expect(screen.getByRole("link", { name: "2027-0012" }).getAttribute("href")).toBe(`/en/job/${JOB}`);
  expect(screen.getByText("Sofa")).toBeTruthy();
  expect(screen.getByText("In Progress")).toBeTruthy();
});

test("Edit sends only what changed, and nothing when nothing did", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const form = document.querySelector("form")!;
  (form.querySelector('input[name="quantity"]') as HTMLInputElement).value = "2";
  (form.querySelector('input[name="description"]') as HTMLInputElement).value = "Two sofas";
  fireEvent.submit(form);
  await waitFor(() =>
    expect(perform).toHaveBeenCalledWith("item-update", { itemId: SOFA, description: "Two sofas", quantity: 2 }),
  );
  fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
  const again = document.querySelector("form")!;
  (again.querySelector('input[name="description"]') as HTMLInputElement).value = ` ${ITEMS[0]!.description} `;
  (again.querySelector('input[name="quantity"]') as HTMLInputElement).value = "1";
  fireEvent.submit(again);
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
  expect(perform).toHaveBeenCalledTimes(1);
});

test("without item:write, Edit is disabled", async () => {
  await open(false);
  expect((screen.getByRole("button", { name: "Edit" }) as HTMLButtonElement).disabled).toBe(true);
});
