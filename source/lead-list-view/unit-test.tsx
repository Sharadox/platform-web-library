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
});

test("a lead without a client says what to do, and stays", async () => {
  await draw(answering({ "lead-read": { ...lead, partyId: null, followUps: [] } }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Make a Quotation" })));
  expect(screen.getByText(/add the person in Clients first/)).toBeTruthy();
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
