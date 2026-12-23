import { expect, test, vi } from "vitest";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import { appointmentHandlers } from "@sharadox/platform-web-library/appointment-handler";

const ID = "0193b6f2-0000-7000-8000-000000000001";
const visit = {
  id: ID,
  state: "confirmed",
  startsAt: new Date("2027-01-12T09:00:00Z"),
  endsAt: new Date("2027-01-12T11:00:00Z"),
  teamIds: ["team"],
  accountIds: ["person"],
  vehicleIds: [],
} as unknown as Appointment;

test("each action of an appointment card goes to its operation", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  const actions = appointmentHandlers(perform, ID, visit, "en");
  const span = { startsAt: new Date("2027-01-14T09:00:00Z"), endsAt: new Date("2027-01-14T10:00:00Z") };
  expect(await actions.onConfirm()).toBeNull();
  await actions.onFinish();
  await actions.onCancel("The client is away.");
  await actions.onOfferSlots([span], true);
  await actions.onSetTime(span, false);
  expect(perform.mock.calls).toEqual([
    ["appointment-confirm", { appointmentId: ID }],
    ["appointment-finish", { appointmentId: ID }],
    ["appointment-cancel", { appointmentId: ID, reason: "The client is away." }],
    ["appointment-slot-offer", { appointmentId: ID, slots: [span], outsideWorkingHours: true }],
    ["appointment-update", { appointmentId: ID, ...span, outsideWorkingHours: false }],
  ]);
});

test("the free slots suggested for what the visit books, as times", async () => {
  const perform = vi.fn(async () => ({
    result: { slots: [{ startsAt: "2027-01-14T09:00:00.000Z", endsAt: "2027-01-14T11:00:00.000Z" }] },
  }));
  const actions = appointmentHandlers(perform, ID, Promise.resolve(visit), "en");
  expect(await actions.suggestSlots(120, 3)).toEqual([
    { startsAt: new Date("2027-01-14T09:00:00.000Z"), endsAt: new Date("2027-01-14T11:00:00.000Z") },
  ]);
  expect(perform).toHaveBeenCalledWith("appointment-slot-suggest", {
    teamIds: ["team"],
    accountIds: ["person"],
    vehicleIds: [],
    durationMinutes: 120,
    count: 3,
    exceptAppointmentId: ID,
  });
});

test("a suggestion refused gives no slots", async () => {
  const actions = appointmentHandlers(async () => ({ reason: "action" }), ID, visit, "en");
  expect(await actions.suggestSlots(120, 3)).toEqual([]);
});

test("a refusal comes back as the cards take it", async () => {
  const actions = appointmentHandlers(async () => ({ reason: "appointment-closed" }), ID, visit, "en");
  expect(await actions.onConfirm()).toEqual({ reason: "appointment-closed" });
});

test("a refusal the schedule's words don't know comes already in words, in the card's language", async () => {
  const actions = appointmentHandlers(async () => ({ reason: "address-missing" }), ID, visit, "pt");
  expect(await actions.onSetTime({ startsAt: new Date(), endsAt: new Date() }, false)).toEqual({
    reason: "Este trabalho ainda não tem morada: adicione-lhe primeiro a morada do cliente.",
  });
});
