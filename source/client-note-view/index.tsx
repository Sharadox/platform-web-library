"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { PartyNoteList } from "@sharadox/party-web-library/party-note-list";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import type { ClientNoteViewProperties } from "@sharadox/platform-web-library/client-note-view/type";

/**
 * A party's Notes on its page: party-web-library's `PartyNoteList` (Add Note first, each note with its time and
 * Delete), through `party-note-add` and `party-note-delete`, the page read again once changed.
 *
 * @example
 * <ClientNoteView locale="en" party={party} partyId={id} timeZone="Europe/Lisbon" perform={perform} />
 */
export function ClientNoteView({ locale, party, partyId, timeZone, perform }: ClientNoteViewProperties) {
  const router = useRouter();
  // `Promise.resolve` first: the party comes from the server as React's thenable, whose `then` answers nothing.
  const notes = useMemo(() => Promise.resolve(party).then(({ notes }) => notes), [party]);
  const change = async (name: string, input: unknown) => {
    const answer = await toScreenAnswer(perform(name, input));
    if (answer === null) router.refresh();
    return answer;
  };
  return (
    <PartyNoteList
      hideTitle
      locale={locale}
      notes={notes}
      timeZone={timeZone}
      onAdd={(text) => change("party-note-add", { partyId, text })}
      onDelete={(noteId) => change("party-note-delete", { partyId, noteId })}
    />
  );
}
