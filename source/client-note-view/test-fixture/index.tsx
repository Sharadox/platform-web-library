import { ClientNoteView } from "@sharadox/platform-web-library/client-note-view";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";

const party = testParty();

/** A client's notes in Portuguese. */
export default function ClientNoteViewFixture() {
  return (
    <ClientNoteView
      locale="pt"
      party={Promise.resolve({
        ...party,
        notes: [
          {
            id: "0193f0a0-0000-7000-8000-0000000000c2",
            text: "Pediu para trocar o tecido da almofada central por um veludo mais escuro; enviar amostras para aprovação antes de cortar.",
            createdAt: new Date("2027-01-05T09:30:00Z"),
            createdBy: null,
          },
          ...party.notes,
        ],
      })}
      partyId={party.id}
      timeZone="Europe/Lisbon"
      perform={async () => ({ result: null })}
    />
  );
}
