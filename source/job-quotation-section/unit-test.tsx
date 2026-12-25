// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobQuotationSection } from "@sharadox/platform-web-library/job-quotation-section";
import { renderJob } from "../test-fixture/job-render";
import { ITEMS, JOB, JOB_DETAIL, QUOTATIONS, TOTALS } from "../test-fixture/job-fixture";
import type { QuotationEditorProperties } from "@sharadox/work-web-library/quotation-editor/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
/** The editor stands in as its buttons, each calling what it is given. */
let editor: QuotationEditorProperties | undefined;
vi.mock("@sharadox/work-web-library/quotation-editor", () => ({
  QuotationEditor: (properties: QuotationEditorProperties) => {
    editor = properties;
    return <p>Editor {properties.editable ? "editable" : "read-only"}</p>;
  },
}));
afterEach(() => {
  cleanup();
  refresh.mockClear();
  editor = undefined;
});
type Answer = { result: unknown } | { reason: string };
const draft = { ...QUOTATIONS[0]!, id: "q3", version: 3, number: "2027/13", state: "draft" };
const sent = { ...QUOTATIONS[0]!, id: "q4", version: 4, number: "2027/14", state: "sent", total: null };

const open = async ({
  state = "quoted",
  write = true,
  versions = [sent, draft, ...QUOTATIONS],
  answers = {} as Record<string, Answer>,
  numberingStyle = undefined as "name" | "code" | undefined,
} = {}) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(
    async (name) => answers[name] ?? { result: null },
  );
  await renderJob(
    <JobQuotationSection
      locale="en"
      perform={perform}
      currency="EUR"
      validityDays={30}
      job={Promise.resolve({ ...JOB_DETAIL, state } as never)}
      quotations={Promise.resolve(versions as never)}
      items={Promise.resolve(ITEMS as never)}
      totals={Promise.resolve(TOTALS as never)}
      itemTypes={Promise.resolve([{ identifier: "sofa", name: "Sofa" }])}
      mayWrite={Promise.resolve(write)}
      {...(numberingStyle ? { numberingStyle } : {})}
    />,
  );
  return perform;
};

test("each version with its state, validity and total; Send a draft, Withdraw a draft or a sent one", async () => {
  const perform = await open();
  const cards = within(screen.getByRole("list", { name: "Versions" })).getAllByRole("listitem");
  expect(cards[0]!.textContent).toContain("Quotation 2027/14 · Version 4");
  expect(cards[0]!.textContent).not.toContain("Total");
  expect(cards[2]!.textContent).toContain("Accepted");
  expect(cards[2]!.textContent).toContain("Total €");
  expect(within(cards[2]!).queryByRole("button")).toBeNull();
  expect(within(cards[0]!).queryByRole("button", { name: "Send" })).toBeNull();
  fireEvent.click(within(cards[1]!).getByRole("button", { name: "Send" }));
  expect(await screen.findByText("Quotation sent.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("quotation-send", { quotationId: "q3" });
  fireEvent.click(within(cards[0]!).getByRole("button", { name: "Withdraw" }));
  expect(await screen.findByText("Quotation withdrawn.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("quotation-withdraw", { quotationId: "q4" });
  expect(screen.getByText("Editor editable")).toBeTruthy();
});

test("no doubled heading over the lines: the editor's own heading only", async () => {
  await open();
  expect(screen.queryByRole("heading", { name: "Lines and Prices" })).toBeNull();
});

test("the editor's changes go through the operations, and Send freezes a new version first", async () => {
  const perform = await open({ answers: { "quotation-freeze": { result: { quotationId: "q5" } } } });
  await editor!.onItemAdd({ itemType: "sofa", description: "Footstool", quantity: 1 });
  await editor!.onItemRemove("i1");
  await editor!.onPriceSet("i1", { amount: 12_500, currency: "EUR" });
  await editor!.onDiscountAdd({ description: "Spring", basisPoints: 500 });
  await editor!.onDiscountRemove("d1");
  expect(await editor!.onSend()).toBeNull();
  expect(perform.mock.calls).toEqual([
    ["item-create", { jobId: JOB, itemType: "sofa", description: "Footstool", quantity: 1 }],
    ["item-cancel", { itemId: "i1" }],
    ["item-price-set", { itemId: "i1", unitAmount: 12_500 }],
    ["discount-create", { jobId: JOB, description: "Spring", basisPoints: 500 }],
    ["discount-delete", { discountId: "d1" }],
    ["quotation-freeze", { jobId: JOB, validityDays: 30 }],
    ["quotation-send", { quotationId: "q5" }],
  ]);
  expect(refresh).toHaveBeenCalledTimes(6);
  await expect(editor!.discounts).resolves.toEqual(JOB_DETAIL.discounts);
});

test("a refused freeze sends nothing; a refused change reads nothing again", async () => {
  const perform = await open({
    answers: { "quotation-freeze": { reason: "item-unpriced" }, "item-cancel": { reason: "scope" } },
  });
  expect(await editor!.onSend()).toEqual({ reason: "item-unpriced" });
  expect(await editor!.onItemRemove("i1")).toEqual({ reason: "This isn't yours to change." });
  expect(perform).not.toHaveBeenCalledWith("quotation-send", expect.anything());
  expect(refresh).not.toHaveBeenCalled();
});

test("Send refused for terms not ready in the client's language says so in words", async () => {
  await open({ answers: { "quotation-freeze": { reason: "terms-version-missing" } } });
  expect(await editor!.onSend()).toEqual({
    reason:
      "The company's terms aren't ready in this client's language yet, so the quotation can't be sent. Please try again after the next update, or ask the administrator.",
  });
});

test("accepted, or without quotation:write, everything is read-only; no version yet says how to start", async () => {
  await open({ state: "accepted" });
  expect(screen.getByText("Editor read-only")).toBeTruthy();
  cleanup();
  await open({ write: false, versions: [draft] });
  expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
  expect(screen.getByText("Editor read-only")).toBeTruthy();
  cleanup();
  await open({ versions: [] });
  expect(screen.getByRole("heading", { name: "No Quotations Yet" })).toBeTruthy();
  await waitFor(() => expect(editor).toBeDefined());
});

test("each version's number with its code when the numbering style says so", async () => {
  await open({ numberingStyle: "code" });
  const cards = within(screen.getByRole("list", { name: "Versions" })).getAllByRole("listitem");
  expect(cards[0]!.textContent).toContain("OR 2027/14 · Version 4");
});
