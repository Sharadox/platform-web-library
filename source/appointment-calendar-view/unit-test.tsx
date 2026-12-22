// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { AppointmentCalendarView } from "@sharadox/platform-web-library/appointment-calendar-view";
import { scheduleResources } from "@sharadox/platform-web-library/schedule-resource";
import { APPOINTMENTS, SCHEDULE_WORDS_FIXTURE, STAFF, TEAMS, VEHICLES } from "../test-fixture/schedule-fixture";

afterEach(cleanup);

const resources = scheduleResources({ words: SCHEDULE_WORDS_FIXTURE, teams: TEAMS, staff: STAFF, vehicles: VEHICLES });

const draw = async (perform = vi.fn(async () => ({ result: { items: [] } }) as never)) => {
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <AppointmentCalendarView
          locale="en"
          timeZone="Europe/Lisbon"
          today="2027-01-11"
          appointments={Promise.resolve(APPOINTMENTS)}
          titles={Promise.resolve({ [APPOINTMENTS[0]!.id]: "Curtain Installation · Job 2027-0012" })}
          resources={Promise.resolve(resources)}
          durationMinutes={120}
          slotsOffered={3}
          mayWrite={Promise.resolve(true)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  return perform;
};

test("the month's visits, titled by their tasks or as visits, and a filter by team, person and vehicle", async () => {
  await draw();
  expect(screen.getAllByText(/Curtain Installation · Job 2027-0012/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/^Visit/).length).toBeGreaterThan(0);
  expect(screen.getByRole("combobox", { name: /Show|Filter/ })).toBeTruthy();
  expect(screen.getByText("Choose a visit on the calendar to see it here.")).toBeTruthy();
});

test("a visit chosen opens its card, with what the account may do", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getAllByText(/Curtain Installation · Job 2027-0012/)[0]!));
  expect(screen.getByRole("button", { name: "Mark Done" })).toBeTruthy();
  expect(document.body.textContent).toContain("Installation");
});

test("moving to another month reads its visits", async () => {
  const perform = await draw(
    vi.fn(
      async () =>
        ({
          result: {
            items: [{ ...APPOINTMENTS[0]!, startsAt: "2027-02-10T09:00:00.000Z", endsAt: "2027-02-10T12:00:00.000Z" }],
          },
        }) as never,
    ),
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Next/ })));
  expect(perform).toHaveBeenCalledWith("appointment-list", {
    from: new Date("2027-01-25T00:00:00.000Z"),
    to: new Date("2027-03-15T00:00:00.000Z"),
  });
});

test("a month that couldn't be read keeps what was shown", async () => {
  const perform = await draw(vi.fn(async () => ({ reason: "action" }) as never));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Next/ })));
  expect(perform).toHaveBeenCalled();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Previous/ })));
  expect(screen.getAllByText(/Curtain Installation · Job 2027-0012/).length).toBeGreaterThan(0);
});
