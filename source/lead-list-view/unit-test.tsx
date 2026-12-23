// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { testLeadView } from "@sharadox/lead-web-library/lead-test-view";
import { LeadListView } from "@sharadox/platform-web-library/lead-list-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";
import type { LeadView } from "@sharadox/lead-web-library/lead-card/type";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
/** Reading the page again: done at once, unless a test holds it (`refreshing.until`). */
const refreshing = vi.hoisted(() => ({ until: Promise.resolve() }));
vi.mock("@sharadox/platform-web-library/page-refresh", () => ({
  usePageRefresh: () => () => {
    refresh();
    return refreshing.until;
  },
}));

beforeEach(() => {
  push.mockClear();
  refresh.mockClear();
});
afterEach(cleanup);

const PARTY = testParty().id;
const lead = testLeadView({
  id: "0193f0a0-0000-7000-8000-000000000101",
  partyId: PARTY,
  partyName: "Maria Fernandes",
  messageText: "Gostava de um orçamento para estofar um sofá de três lugares.",
  nextFollowUpId: "0193f0a0-0000-7000-8000-000000000301",
  nextFollowUpAt: new Date("2027-01-06T10:00:00Z"),
  state: "following-up",
});

type Answer = { result: unknown } | { reason: string };
const answering = (answers: Record<string, unknown> = {}) =>
  vi.fn<(name: string, input?: unknown) => Promise<Answer>>(async (name) => {
    const answer = answers[name];
    return answer && typeof answer === "object" && "reason" in answer
      ? (answer as { reason: string })
      : { result: answer ?? null };
  });

const draw = async (
  perform: ReturnType<typeof answering>,
  writable = true,
  quotable = true,
  items: LeadView[] = [lead],
  nextCursor: string | null = null,
) =>
  act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <LeadListView
          locale="en"
          state="following-up"
          timeZone="Europe/Lisbon"
          now={new Date("2027-01-05T10:00:00Z")}
          leads={Promise.resolve({ items, nextCursor })}
          writable={Promise.resolve(writable)}
          quotable={Promise.resolve(quotable)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );

test("Make a Quotation makes the client and the draft job, then opens the job's page", async () => {
  const perform = answering({
    "lead-read": { ...lead, followUps: [] },
    "party-read": testParty(),
    "job-create": { jobId: "0193f0a0-0000-7000-8000-000000000201", number: "LPD-2027-0007" },
    "lead-quote": {},
  });
  await draw(perform);
  expect(screen.getByText("Maria Fernandes")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Make a Quotation" })));
  expect(perform).toHaveBeenCalledWith("lead-quote", {
    leadId: lead.id,
    jobId: "0193f0a0-0000-7000-8000-000000000201",
  });
  expect(push).toHaveBeenCalledWith("/en/job/0193f0a0-0000-7000-8000-000000000201");
  // Said at once, while the job's page is on its way: what was done.
  expect(screen.getByRole("status").textContent).toBe("Quotation made.");
});

const JOB = "0193f0a0-0000-7000-8000-000000000201";
const BOOKING = "Nome: Ana Silva\nEmail: ana@example.com\nPedidos: Sofás";
const quoting = (answers: Record<string, unknown>) =>
  answering({
    "lead-read": { ...lead, partyId: null, messageText: BOOKING, followUps: [] },
    "party-list": { items: [], nextCursor: null },
    "party-read": testParty({ name: "Ana Silva" }),
    "job-create": { jobId: JOB, number: "LPD-2027-0012" },
    "lead-quote": {},
    ...answers,
  });

test("a lead without a client: the client is chosen in a dialog, found by a search, then the job is made", async () => {
  const found = testParty({ id: "0193f0a0-0000-7000-8000-0000000000b2", name: "Ana Silva" });
  const perform = quoting({});
  await draw(perform);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Make a Quotation" })));
  const dialog = screen.getByRole("dialog", { name: "Choose the Client" });
  // Nobody with the lead's Email: the search starts from the lead's name.
  expect((within(dialog).getByRole("searchbox") as HTMLInputElement).value).toBe("Ana Silva");
  perform.mockImplementation(async (name) =>
    name === "party-list"
      ? {
          result: {
            items: [{ id: found.id, name: "Ana Silva", email: null, kind: "person", roles: [] }],
            nextCursor: null,
          },
        }
      : name === "party-read"
        ? { result: found }
        : name === "job-create"
          ? { result: { jobId: JOB, number: "LPD-2027-0012" } }
          : { result: null },
  );
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Search" })));
  expect(perform).toHaveBeenLastCalledWith("party-list", { search: "Ana Silva" });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Choose Ana Silva" })));
  expect(perform).toHaveBeenCalledWith("lead-update", { leadId: lead.id, partyId: found.id });
  expect(push).toHaveBeenCalledWith(`/en/job/${JOB}`);
  expect(screen.queryByRole("searchbox")).toBeNull();
});

test("a lead without a client: a new client is made from the lead's name and Email", async () => {
  const perform = quoting({ "party-create": { partyId: "0193f0a0-0000-7000-8000-0000000000b3" } });
  await draw(perform);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Make a Quotation" })));
  const dialog = screen.getByRole("dialog", { name: "Choose the Client" });
  expect((within(dialog).getByLabelText("Name") as HTMLInputElement).value).toBe("Ana Silva");
  expect((within(dialog).getByLabelText("Email") as HTMLInputElement).value).toBe("ana@example.com");
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Add Client" })));
  expect(perform).toHaveBeenCalledWith("party-create", {
    name: "Ana Silva",
    kind: "person",
    roles: ["client"],
    emails: ["ana@example.com"],
  });
  expect(perform).toHaveBeenCalledWith("lead-update", {
    leadId: lead.id,
    partyId: "0193f0a0-0000-7000-8000-0000000000b3",
  });
  expect(push).toHaveBeenCalledWith(`/en/job/${JOB}`);
});

test("a new client refused keeps the dialog, saying why; Cancel leaves the lead without a client", async () => {
  const perform = quoting({ "party-create": { reason: "name-invalid" } });
  await draw(perform);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Make a Quotation" })));
  const dialog = screen.getByRole("dialog", { name: "Choose the Client" });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Add Client" })));
  expect(within(dialog).getByRole("alert").textContent).toBeTruthy();
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" })));
  expect(screen.getByText(/choose one or add one first/)).toBeTruthy();
  expect(push).not.toHaveBeenCalled();
});

test("Follow Up plans it in the company's time zone; Done and Lost record it; the page is read again", async () => {
  const perform = answering();
  await draw(perform);
  fireEvent.click(screen.getByRole("button", { name: "Follow Up" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Note"), { target: { value: "Ligar sobre as amostras." } });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Save" })));
  const [, input] = perform.mock.calls.find(([name]) => name === "lead-follow-up-add")!;
  expect(input).toMatchObject({ leadId: lead.id, noteText: "Ligar sobre as amostras." });
  expect((input as { dueAt: string }).dueAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Follow-Up Done" })));
  expect(perform).toHaveBeenCalledWith("lead-follow-up-finish", { followUpId: lead.nextFollowUpId });
  fireEvent.click(screen.getByRole("button", { name: "Mark as Lost" }));
  const lost = screen.getAllByRole("dialog").at(-1)!;
  fireEvent.change(within(lost).getByLabelText("Reason"), { target: { value: "Chose another workshop." } });
  await act(async () => fireEvent.click(within(lost).getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("lead-lose", { leadId: lead.id, reasonText: "Chose another workshop." });
  expect(refresh).toHaveBeenCalledTimes(3);
  // Each said once the page is drawn again.
  expect(screen.getAllByRole("status").map((toast) => toast.textContent)).toEqual([
    "Follow-up added.",
    "Follow-up done.",
    "Marked as lost.",
  ]);
});

test("a change's notification waits until the page is drawn again", async () => {
  await draw(answering());
  let drawn: () => void = () => {};
  refreshing.until = new Promise((resolve) => (drawn = resolve));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Follow-Up Done" })));
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("status")).toBeNull();
  await act(async () => drawn());
  expect(screen.getByRole("status").textContent).toBe("Follow-up done.");
  refreshing.until = Promise.resolve();
});

test("a refused change isn't read again", async () => {
  await draw(answering({ "lead-follow-up-finish": { reason: "follow-up-done" } }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Follow-Up Done" })));
  expect(refresh).not.toHaveBeenCalled();
});

test("without `lead:write`, no buttons; without making clients and jobs, no Make a Quotation", async () => {
  await draw(answering(), false);
  expect(screen.queryByRole("button", { name: "Follow Up" })).toBeNull();
  cleanup();
  await draw(answering(), true, false);
  expect(screen.queryByRole("button", { name: "Make a Quotation" })).toBeNull();
  expect(screen.getByRole("button", { name: "Follow Up" })).toBeTruthy();
});

test("the next pages come with their Parties' names; one that can't be read has none", async () => {
  const other = testLeadView({
    id: "0193f0a0-0000-7000-8000-000000000102",
    partyId: "0193f0a0-0000-7000-8000-0000000000a9",
  });
  const perform = vi.fn(async (name: string): Promise<Answer> =>
    name === "lead-list"
      ? { result: { items: [other, { ...lead, id: "0193f0a0-0000-7000-8000-000000000103" }], nextCursor: null } }
      : name === "party-read" && perform.mock.calls.filter(([called]) => called === "party-read").length === 1
        ? { reason: "authorization" }
        : { result: testParty() },
  );
  vi.stubGlobal("IntersectionObserver", undefined);
  await draw(perform as never, true, true, [lead], "next");
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(perform).toHaveBeenCalledWith("lead-list", { state: "following-up", cursor: "next" });
  expect(screen.getAllByText("Maria Fernandes").length).toBeGreaterThanOrEqual(2);
  vi.unstubAllGlobals();
});

test("the next pages' texts in the screen's language too: the booking form's labels and its requests named", async () => {
  const booking = testLeadView({
    id: "0193f0a0-0000-7000-8000-000000000104",
    partyId: null,
    messageText: "Nome: Ana\nPedidos: sofas",
  });
  const perform = vi.fn(async (): Promise<Answer> => ({ result: { items: [booking], nextCursor: null } }));
  vi.stubGlobal("IntersectionObserver", undefined);
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <LeadListView
          locale="en"
          state="new"
          timeZone="Europe/Lisbon"
          now={new Date("2027-01-05T10:00:00Z")}
          leads={Promise.resolve({ items: [], nextCursor: "next" })}
          writable={Promise.resolve(true)}
          quotable={Promise.resolve(true)}
          perform={perform as never}
          requests={{ sofas: "Sofas & Armchairs" }}
        />
      </ToastProvider>,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  expect(document.body.textContent).toContain("Name: Ana\nRequests: Sofas & Armchairs");
  vi.unstubAllGlobals();
});
