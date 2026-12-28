// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import { AppointmentCard } from "@sharadox/platform-web-library/appointment-card";
import type { AppointmentCardProperties } from "@sharadox/platform-web-library/appointment-card/type";

afterEach(cleanup);

const ID = "0193b6f2-0000-7000-8000-000000000001";
const visit = (state: Appointment["state"]): Appointment => ({
  id: ID,
  state,
  startsAt: new Date("2027-01-12T09:00:00Z"),
  endsAt: new Date("2027-01-12T11:00:00Z"),
  addressId: "0193b6f2-0000-7000-8000-0000000000a1",
  teamIds: ["team"],
  accountIds: [],
  vehicleIds: ["van"],
  slots:
    state === "tentative"
      ? [
          {
            id: "slot-1",
            startsAt: new Date("2027-01-13T09:00:00Z"),
            endsAt: new Date("2027-01-13T11:00:00Z"),
            chosen: false,
          },
        ]
      : [],
  canceledReason: null,
  createdAt: new Date("2027-01-01T09:00:00Z"),
  confirmedAt: null,
  doneAt: null,
  canceledAt: null,
  sequence: 1,
});

const draw = async (properties: Partial<AppointmentCardProperties> & Pick<AppointmentCardProperties, "mode">) => {
  const perform = vi.fn(async (name: string) =>
    name === "appointment-slot-suggest"
      ? { result: { slots: [{ startsAt: "2027-01-14T09:00:00.000Z", endsAt: "2027-01-14T11:00:00.000Z" }] } }
      : { result: null },
  );
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <AppointmentCard
          locale="en"
          timeZone="Europe/Lisbon"
          appointmentId={ID}
          appointment={visit("planned")}
          title="Curtain Installation · Job 1024"
          durationMinutes={120}
          slotsOffered={3}
          perform={perform}
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return perform;
};

test("staff mode: a planned visit offers Confirm, Offer Slots, Set Time and Cancel Visit to an account that may", async () => {
  const perform = await draw({ mode: "staff", mayWrite: Promise.resolve(true), names: { teams: { team: "Fitters" } } });
  expect(screen.getByText("Curtain Installation · Job 1024")).toBeTruthy();
  expect(screen.getByText("Fitters")).toBeTruthy();
  for (const name of ["Confirm", "Offer Slots", "Set Time", "Cancel Visit"])
    expect(screen.getByRole("button", { name })).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirm" })));
  expect(perform).toHaveBeenCalledWith("appointment-confirm", { appointmentId: ID });
});

test("staff mode: Offer Slots fills the offer with the free slots suggested for what the visit books", async () => {
  const perform = await draw({ mode: "staff", mayWrite: true });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Offer Slots" })));
  expect(perform).toHaveBeenCalledWith("appointment-slot-suggest", {
    teamIds: ["team"],
    accountIds: [],
    vehicleIds: ["van"],
    durationMinutes: 120,
    count: 3,
    exceptAppointmentId: ID,
  });
});

test("staff mode: an account that may not change the visit sees it without buttons", async () => {
  await draw({ mode: "staff", mayWrite: Promise.resolve(false) });
  expect(screen.getByText("To Confirm")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("staff mode: without being told, the account may not change it", async () => {
  await draw({ mode: "staff" });
  expect(screen.queryByRole("button")).toBeNull();
});

test("client mode: the client picks one of the times offered", async () => {
  const perform = await draw({ mode: "client", appointment: Promise.resolve(visit("tentative")) });
  const slot = screen.getAllByRole("button")[0]!;
  await act(async () => fireEvent.click(slot));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Confirm/ })));
  expect(perform).toHaveBeenCalledWith("appointment-slot-choose", { appointmentId: ID, slotId: "slot-1" });
});

test("client mode: choosing says so in a notification; a refusal in the platform's words", async () => {
  await draw({ mode: "client", appointment: Promise.resolve(visit("tentative")) });
  await act(async () => fireEvent.click(screen.getAllByRole("button")[0]!));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Confirm/ })));
  expect(screen.getByRole("status")).toBeTruthy();
  cleanup();
  await draw({
    mode: "client",
    appointment: Promise.resolve(visit("tentative")),
    perform: vi.fn(async () => ({ reason: "authentication" })) as never,
  });
  await act(async () => fireEvent.click(screen.getAllByRole("button")[0]!));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Confirm/ })));
  expect(screen.getByRole("alert").textContent).toContain("Please confirm it's you first, then try again.");
});
