// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobNoteList } from "@sharadox/platform-web-library/job-note-list";
import { renderJob } from "../test-fixture/job-render";
import { JOB_DETAIL } from "../test-fixture/job-fixture";
import type { Job } from "@sharadox/work-web-library/job-select/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
type Answer = { result: unknown } | { reason: string };
const JOB = {
  ...JOB_DETAIL,
  notes: [{ id: "n1", text: "Client prefers mornings.", createdAt: new Date("2027-01-04T10:00:00Z"), createdBy: null }],
} as unknown as Job;

const open = async (may = true, answer: () => Promise<Answer> = async () => ({ result: { noteId: "n2" } })) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(answer);
  await renderJob(
    <JobNoteList locale="en" perform={perform} job={Promise.resolve(JOB)} mayAdd={Promise.resolve(may)} />,
  );
  return perform;
};

test("the job's notes, and Add Note shows the new one at once, then says so", async () => {
  let answer: (value: Answer) => void = () => {};
  const perform = await open(true, () => new Promise<Answer>((resolve) => (answer = resolve)));
  expect(screen.getByText("Client prefers mornings.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: " The frame is cracked. " } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(perform).toHaveBeenCalledWith("job-note-add", { jobId: JOB.id, text: "The frame is cracked." });
  expect(screen.getByText("The frame is cracked.")).toBeTruthy();
  expect(screen.getByText("Saving…")).toBeTruthy();
  await act(async () => answer({ result: { noteId: "n2" } }));
  expect(await screen.findByText("Note added.")).toBeTruthy();
  expect(refresh).toHaveBeenCalled();
});

test("a refused note goes back to the form and says why; nothing typed sends nothing; without the way, no Add Note", async () => {
  const perform = await open(true, async () => ({ reason: "scope" }));
  fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(perform).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: "Cracked" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  expect((screen.getByRole("textbox", { name: "Note" }) as HTMLTextAreaElement).value).toBe("Cracked");
  expect(screen.queryAllByText("Cracked").filter((element) => element.tagName === "P")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("textbox", { name: "Note" })).toBeNull();
  cleanup();
  await open(false);
  expect(screen.queryByRole("button", { name: "Add Note" })).toBeNull();
});

test("with the notes read with their authors (job-note-list), each says who wrote it and when", async () => {
  await renderJob(
    <JobNoteList
      locale="en"
      perform={vi.fn()}
      job={Promise.resolve(JOB)}
      notes={Promise.resolve([
        { id: "n1", text: "Client prefers mornings.", createdAt: "2027-01-04T10:00:00.000Z", author: "Ana Teixeira" },
        { id: "n3", text: "Reminder sent.", createdAt: "2027-01-05T10:00:00.000Z", author: null },
      ])}
      mayAdd={Promise.resolve(false)}
    />,
  );
  expect(screen.getByText("Ana Teixeira · 4 January 2027")).toBeTruthy();
  expect(screen.getByText("5 January 2027")).toBeTruthy();
});

// The admin's first note on a job: Save said nothing (shot of the development job page).
test("the first note of a job without any shows at once, says Note added, and stays until the job is read again", async () => {
  const perform = vi.fn(async () => ({ result: { noteId: "n1" } }));
  await renderJob(
    <JobNoteList
      locale="en"
      perform={perform}
      job={Promise.resolve({ ...JOB, notes: [] } as unknown as Job)}
      mayAdd={Promise.resolve(true)}
    />,
  );
  expect(screen.getByText("No notes yet.", { exact: false })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: "First." } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(await screen.findByText("Note added.")).toBeTruthy();
  // Saved, and still there (no longer pending) while the job is read again: never back to "No notes yet".
  expect(screen.getByText("First.")).toBeTruthy();
  expect(screen.queryByText("Saving…")).toBeNull();
  expect(screen.queryByText("No notes yet.", { exact: false })).toBeNull();
});

test("Add Note sits in the Notes card's heading row, before the notes", async () => {
  await open(true);
  const add = screen.getByRole("button", { name: "Add Note" });
  // The card's own action, beside its heading (`actionPlace="head"`), not a row under the notes.
  expect(add.parentElement!.parentElement!.hasAttribute("data-card")).toBe(true);
  expect(
    add.compareDocumentPosition(screen.getByText("Client prefers mornings.")) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});
