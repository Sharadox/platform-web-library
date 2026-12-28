// @vitest-environment happy-dom
import PageFixture from "./test-fixture";
import { settlePage } from "../test-fixture/page-settle";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { SchedulePage } from "@sharadox/platform-web-library/schedule-page";
import { createFixtureScreen, type FixtureResults } from "../test-fixture/screen-fixture";
import { SCHEDULE_WORDS_FIXTURE, VISIT_TASKS } from "../test-fixture/schedule-fixture";
import { SCHEDULE_RESULTS } from "./test-fixture/results";
import { createRealScreens } from "../test-fixture/real-screen";
import { createTestAddress } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import { expectPageFollow } from "../test-fixture/page-follow-expect";
import { expectTypingKept } from "../test-fixture/typing-keep-expect";

// To Schedule's Offer Slots and Set Time read the page again once a visit is booked.
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const draw = async (denied: readonly string[] = [], results: FixtureResults = SCHEDULE_RESULTS, today?: string) => {
  const reads: string[] = [];
  const fixture = createFixtureScreen({ results, words: SCHEDULE_WORDS_FIXTURE, denied });
  const page = {
    ...fixture,
    read: <Result,>(name: string, input?: unknown) => {
      reads.push(`${name} ${JSON.stringify(input ?? {})}`);
      return fixture.read<Result>(name, input);
    },
  };
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <SchedulePage
          screen={page}
          timeZone="Europe/Lisbon"
          scheduling={{ slotMinutes: 120, slotsOffered: 3 }}
          {...(today && { today })}
        />
      </ToastProvider>,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  return reads;
};

const sections = () =>
  screen
    .getAllByRole("region")
    .map((region) => region.id)
    .filter(Boolean);

test("a manager sees the Calendar, To Schedule, Teams, Vehicles and Absences", async () => {
  const reads = await draw([], SCHEDULE_RESULTS, "2027-01-11");
  expect(sections()).toEqual(["calendar", "to-schedule", "team", "vehicle", "absence"]);
  expect(reads).toContain('appointment-list {"from":"2026-12-25T00:00:00.000Z","to":"2027-02-12T00:00:00.000Z"}');
  expect(reads).toContain('absence-list {"from":"2027-01-11"}');
  expect(reads).toContain('vehicle-list {"includeRetired":true}');
  // To Schedule leaves the confirmed visits out.
  expect(screen.getAllByText(VISIT_TASKS[0]!.title).length).toBeGreaterThan(0);
  expect(screen.getByText("No Visit Yet")).toBeTruthy();
});

test("without staff:read there are no Teams or Absences, and their lists aren't read", async () => {
  const reads = await draw(["staff:read"], {
    ...SCHEDULE_RESULTS,
    "team-list": () => Promise.reject(new Error("refused")),
    "staff-list": () => Promise.reject(new Error("refused")),
  });
  expect(sections()).toEqual(["calendar", "to-schedule", "vehicle"]);
  expect(reads.some((read) => read.startsWith("absence-list"))).toBe(false);
});

test("without the visit tasks, the calendar still shows its visits, as visits", async () => {
  const results = Object.fromEntries(Object.entries(SCHEDULE_RESULTS).filter(([name]) => name !== "task-visit-list"));
  await draw([], results, "2027-01-11");
  expect(screen.getAllByText(/^Visit/).length).toBeGreaterThan(0);
});

test("lists that couldn't be read leave their sections saying so, and the visits without their names", async () => {
  const refused = () => Promise.reject(new Error("refused"));
  await draw(
    [],
    { ...SCHEDULE_RESULTS, "team-list": refused, "vehicle-list": refused, "staff-list": refused },
    "2027-01-11",
  );
  const notes = screen.getAllByRole("note").map((note) => note.closest("section")?.id);
  expect(notes).toEqual(["team", "vehicle"]);
  expect(screen.getAllByText(/Curtain and Blackout/).length).toBeGreaterThan(0);
});

test("today is the company's day unless told", async () => {
  vi.useFakeTimers({ now: new Date("2027-07-11T23:30:00Z"), toFake: ["Date"] });
  const reads = await draw();
  expect(reads).toContain('absence-list {"from":"2027-07-12"}');
});

// The page is drawn on the server and its promises sent with it: one that never settles (in a fallback too) keeps the
// response open, so the browser's document never finished loading (Vercel ended it after 300 seconds).
test("its response ends: every promise it sends settles, and its HTML stream ends, its reads answered or refused", async () => {
  expect(await settlePage(PageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
});

// On the platform's real registry: its operations check their input and answer their real shapes, as on the site
// (`appointment-list` takes ISO text and answers `{ items, nextCursor }`).
test("on the real registry, the Calendar shows the month's visits and every section loads", async () => {
  const real = await createRealScreens();
  try {
    const addressId = await createTestAddress({ server: real.test.server } as TestPlatformFlow);
    await real.run("appointment-create", {
      addressId,
      startsAt: "2027-01-12T10:00:00Z",
      endsAt: "2027-01-12T12:00:00Z",
      outsideWorkingHours: true,
    });
    await act(async () =>
      render(
        <ToastProvider label="Notifications" dismissLabel="Dismiss">
          <SchedulePage
            screen={await real.screenFor("office")}
            timeZone="Europe/Lisbon"
            scheduling={{ slotMinutes: 120, slotsOffered: 3 }}
            today="2027-01-11"
          />
        </ToastProvider>,
      ),
    );
    await waitFor(() => expect(screen.getByRole("region", { name: "Calendar" }).textContent).toContain("Visit"), {
      timeout: 10_000,
    });
    expect(screen.queryByText(/couldn.t be loaded/)).toBeNull();
  } finally {
    await real.close();
  }
});

test("follows what others change: the page is read again once the window has the focus back", async () => {
  await expectPageFollow(<PageFixture />, refresh);
});

test("reading the page again keeps what is being typed in Add Absence's form", async () => {
  await expectTypingKept(<PageFixture />, "Add Absence");
});
