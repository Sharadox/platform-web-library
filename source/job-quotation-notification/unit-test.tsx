// @vitest-environment happy-dom
// The Quotation section with work-web-library's real editor (its own unit test mocks it): every change says so.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobQuotationSection } from "@sharadox/platform-web-library/job-quotation-section";
import { renderJob } from "../test-fixture/job-render";
import { ITEMS, JOB_DETAIL, TOTALS } from "../test-fixture/job-fixture";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(cleanup);

type Answer = { result: unknown } | { reason: string };

const open = async () => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(async (name) =>
    name === "quotation-freeze" ? { result: { quotationId: "q5" } } : { result: null },
  );
  await renderJob(
    <JobQuotationSection
      locale="en"
      perform={perform}
      currency="EUR"
      validityDays={30}
      job={Promise.resolve({ ...JOB_DETAIL, state: "draft" } as never)}
      quotations={Promise.resolve([])}
      items={Promise.resolve(ITEMS as never)}
      totals={Promise.resolve(TOTALS as never)}
      itemTypes={Promise.resolve([{ identifier: "sofa", name: "Sofa" }])}
      mayWrite={Promise.resolve(true)}
    />,
  );
  return perform;
};

test("Add Item, with the real editor, says Item Added once saved", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Add Item" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Description"), { target: { value: "Footstool" } });
  fireEvent.change(within(dialog).getByLabelText("Quantity"), { target: { value: "1" } });
  fireEvent.blur(within(dialog).getByLabelText("Quantity"));
  fireEvent.click(within(dialog).getByRole("button", { name: /^(Add|Save)/ }));
  expect((await screen.findByRole("status")).textContent).toContain("Item added.");
  expect(perform).toHaveBeenCalledWith("item-create", expect.objectContaining({ description: "Footstool" }));
});

test("the editor's Send, with the real editor, says Quotation Sent once sent", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect((await screen.findByRole("status")).textContent).toContain("Quotation sent.");
  expect(perform).toHaveBeenCalledWith("quotation-send", { quotationId: "q5" });
});
