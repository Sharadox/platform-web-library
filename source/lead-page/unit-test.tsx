// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { testLeadView } from "@sharadox/lead-web-library/lead-test-view";
import { LeadPage } from "@sharadox/platform-web-library/lead-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

afterEach(cleanup);

test("Add Lead, then the four states' leads, each with its Party's name", async () => {
  const list = vi.fn((input: unknown) => {
    const { state } = input as { state: "new" };
    return {
      items: [
        testLeadView({ id: `0193f0a0-0000-7000-8000-00000000010${state.length}`, state, partyId: testParty().id }),
      ],
      nextCursor: null,
    };
  });
  const view = createFixtureScreen({ results: { "lead-list": list, "party-read": testParty() } });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <LeadPage screen={view} timeZone="Europe/Lisbon" now={new Date("2027-01-05T10:00:00Z")} />
      </ToastProvider>,
    ),
  );
  expect(list.mock.calls.map(([input]) => (input as { state: string }).state)).toEqual([
    "new",
    "following-up",
    "quoted",
    "lost",
  ]);
  // Each state's title once: lead-web-library's section names itself, with no second region around it.
  for (const name of ["New", "Following Up", "Quoted", "Lost"]) {
    expect(screen.getAllByRole("region", { name })).toHaveLength(1);
    expect(screen.getByRole("region", { name }).textContent).toContain("Maria Fernandes");
  }
  expect(screen.getByRole("button", { name: "Add Lead" })).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Make a Quotation" }).length).toBeGreaterThan(0);
});

test("an unreadable Party, or none, leaves the lead without a name", async () => {
  const view = createFixtureScreen({
    results: {
      "lead-list": {
        items: [
          testLeadView({ partyId: testParty().id }),
          testLeadView({ id: "0193f0a0-0000-7000-8000-000000000199", partyId: null }),
        ],
        nextCursor: null,
      },
    },
    denied: ["lead:write", "lead:create"],
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <LeadPage screen={view} timeZone="Europe/Lisbon" />
      </ToastProvider>,
    ),
  );
  expect(screen.getAllByText("No Client Yet").length).toBe(8);
  expect(screen.queryByRole("button", { name: "Add Lead" })).toBeNull();
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// The booking form sends its choices by key; older leads have their Portuguese names. Both read in the screen's language.
test("a booking's requests named in the screen's language, from the configuration's words in every language", async () => {
  const view = createFixtureScreen({
    results: {
      "lead-list": {
        items: [
          testLeadView({ partyId: null, messageText: "Nome: Ana\nPedidos: sofas, other" }),
          testLeadView({
            id: "0193f0a0-0000-7000-8000-000000000199",
            partyId: null,
            messageText: "Nome: Rui\nPedidos: Sofás & Cadeirões",
          }),
        ],
        nextCursor: null,
      },
    },
    allWords: {
      en: { "platform.lead_request.sofas": "Sofas & Armchairs", "platform.lead_request.other": "Others" },
      pt: { "platform.lead_request.sofas": "Sofás & Cadeirões", "platform.lead_request.other": "Outros" },
    },
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <LeadPage screen={view} timeZone="Europe/Lisbon" />
      </ToastProvider>,
    ),
  );
  const text = screen.getByRole("region", { name: "New" }).textContent;
  expect(text).toContain("Requests: Sofas & Armchairs, Others");
  expect(text).toContain("Name: Rui\nRequests: Sofas & Armchairs");
  expect(text).not.toContain("Sofás");
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Add Lead's form", async () => {
  await expectTypingKept(<PageFixture />, "Add Lead");
});
