// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { inSection, sectionHead } from "../test-fixture/section-frame";
import { JobApprovalSection } from "@sharadox/platform-web-library/job-approval-section";
import { renderJob } from "../test-fixture/job-render";
import { APPROVALS, CHANGE_ORDER, JOB } from "../test-fixture/job-fixture";
import type { JobApprovalEntry } from "@sharadox/platform-web-library/job-approval-section/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
type Answer = { result: unknown } | { reason: string };
const ENTRIES = [
  { approval: { ...APPROVALS[0]!, description: "The fabric for the seat." }, changeOrder: null },
  { approval: APPROVALS[1]!, changeOrder: CHANGE_ORDER },
  { approval: APPROVALS[2]!, changeOrder: null },
] as unknown as JobApprovalEntry[];

const open = async ({ create = true, write = true, entries = ENTRIES, answer = { result: null } as Answer } = {}) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(async () => answer);
  await renderJob(
    inSection(
      <JobApprovalSection
        locale="en"
        perform={perform}
        jobId={Promise.resolve(JOB)}
        approvals={Promise.resolve(entries)}
        mayCreate={Promise.resolve(create)}
        mayWrite={Promise.resolve(write)}
      />,
    ),
  );
  return perform;
};
const card = (title: RegExp) => screen.getByRole("heading", { name: title }).closest("li")!;

test("each approval as a card; a change order with its totals; Send a draft, Withdraw a sent one", async () => {
  const perform = await open();
  expect(within(card(/Emerald green velvet/)).getByText("The fabric for the seat.")).toBeTruthy();
  expect(within(card(/Emerald green velvet/)).queryByRole("button")).toBeNull();
  expect(within(card(/footstool/)).getByText("Difference")).toBeTruthy();
  expect(within(card(/footstool/)).queryByRole("button", { name: "Send to Client" })).toBeNull();
  fireEvent.click(within(card(/Piping/)).getByRole("button", { name: "Send to Client" }));
  expect(await screen.findByText("Sent to the client.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("approval-send", { approvalId: APPROVALS[2]!.id });
  fireEvent.click(within(card(/footstool/)).getByRole("button", { name: "Withdraw" }));
  expect(await screen.findByText("Withdrawn.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("approval-withdraw", { approvalId: APPROVALS[1]!.id });
});

test("Add Approval: what the client approves, its kind and description, then approval-create", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Add Approval" }));
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(screen.getByText("Type what the client approves.")).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "What the Client Approves" }), {
    target: { value: " Oak legs " },
  });
  fireEvent.click(screen.getByRole("combobox", { name: "Kind" }));
  fireEvent.click(screen.getByRole("option", { name: "Sample" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Description (Optional)" }), {
    target: { value: " Stained dark. " },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText("Approval added.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("approval-create", {
    jobId: JOB,
    title: "Oak legs",
    kind: "sample",
    description: "Stained dark.",
  });
  await waitFor(() => expect(screen.queryByRole("textbox", { name: "What the Client Approves" })).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: "Add Approval" }));
  fireEvent.change(screen.getByRole("textbox", { name: "What the Client Approves" }), {
    target: { value: "Brass nails" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  await waitFor(() =>
    expect(perform).toHaveBeenLastCalledWith("approval-create", { jobId: JOB, title: "Brass nails", kind: "sample" }),
  );
});

test("a refused one keeps the form; Cancel closes it; without the ways, no buttons; none says so", async () => {
  await open({ answer: { reason: "scope" } });
  fireEvent.click(screen.getByRole("button", { name: "Add Approval" }));
  fireEvent.change(screen.getByRole("textbox", { name: "What the Client Approves" }), {
    target: { value: "Oak legs" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("textbox", { name: "What the Client Approves" })).toBeNull();
  cleanup();
  await open({ create: false, write: false });
  expect((screen.getByRole("button", { name: "Add Approval" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByRole("button", { name: "Withdraw" })).toBeNull();
  cleanup();
  await open({ entries: [] });
  expect(screen.getByRole("heading", { name: "No Approvals" })).toBeTruthy();
});

test("Add shows the new approval at once, marked as adding, and takes it back when refused", async () => {
  let answer: (value: Answer) => void = () => {};
  const perform = vi.fn(() => new Promise<Answer>((resolve) => (answer = resolve)));
  await renderJob(
    <JobApprovalSection
      locale="en"
      perform={perform}
      jobId={Promise.resolve(JOB)}
      approvals={Promise.resolve(ENTRIES)}
      mayCreate={Promise.resolve(true)}
      mayWrite={Promise.resolve(true)}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Add Approval" }));
  fireEvent.change(screen.getByRole("textbox", { name: "What the Client Approves" }), {
    target: { value: "Oak legs" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  // At once: the form closes and the new one shows in the list, marked as adding.
  expect(screen.queryByRole("textbox", { name: "What the Client Approves" })).toBeNull();
  const added = card(/Oak legs/);
  expect(within(added).getByText("Adding…")).toBeTruthy();
  answer({ reason: "scope" });
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  expect(screen.queryByRole("heading", { name: /Oak legs/ })).toBeNull();
  expect((screen.getByRole("textbox", { name: "What the Client Approves" }) as HTMLInputElement).value).toBe(
    "Oak legs",
  );
});

test("Add Approval sits in its page section's heading row, before the approvals", async () => {
  await open();
  expect(sectionHead().contains(screen.getByRole("button", { name: "Add Approval" }))).toBe(true);
});
