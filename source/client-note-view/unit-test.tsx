// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ClientNoteView } from "@sharadox/platform-web-library/client-note-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => refresh.mockClear());
afterEach(cleanup);

const party = testParty();
const draw = async (perform: (name: string, input?: unknown) => Promise<{ result: null } | { reason: string }>) =>
  act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientNoteView
          locale="en"
          party={Promise.resolve(party)}
          partyId={party.id}
          timeZone="Europe/Lisbon"
          perform={perform}
        />
      </ToastProvider>,
    ),
  );

test("notes are added and deleted through the party's note operations, then read again", async () => {
  const perform = vi.fn(async () => ({ result: null }));
  await draw(perform);
  expect(screen.getByText(/fabric samples/)).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Delete" })));
  expect(perform).toHaveBeenCalledWith("party-note-delete", { partyId: party.id, noteId: party.notes[0]!.id });
  fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Called back about the cushions." } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(perform).toHaveBeenCalledWith("party-note-add", {
    partyId: party.id,
    text: "Called back about the cushions.",
  });
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("a refused change isn't read again", async () => {
  await draw(vi.fn(async () => ({ reason: "note-missing" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Delete" })));
  expect(refresh).not.toHaveBeenCalled();
});

test("the party as the server sends it (a thenable whose then answers nothing) still shows its notes", async () => {
  const { flightThenable } = await import("@sharadox/platform-web-library/test-fixture/flight-thenable");
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ClientNoteView
          locale="en"
          party={flightThenable(party)}
          partyId={party.id}
          timeZone="Europe/Lisbon"
          perform={vi.fn()}
        />
      </ToastProvider>,
    ),
  );
  expect(screen.getByText(/fabric samples/)).toBeTruthy();
});
