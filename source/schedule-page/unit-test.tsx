// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { SchedulePage } from "@sharadox/platform-web-library/schedule-page";
import { createFixtureScreen, type FixtureResults } from "../test-fixture/screen-fixture";
import { SCHEDULE_WORDS_FIXTURE, VISIT_TASKS } from "../test-fixture/schedule-fixture";
import { SCHEDULE_RESULTS } from "./test-fixture/results";

// To Schedule's Offer Slots and Set Time read the page again once a visit is booked.
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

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
