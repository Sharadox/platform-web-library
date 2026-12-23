"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { LEAD_AREA_WORDS } from "@sharadox/platform-web-library/lead-words";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";
import type { LeadClientDialogProperties } from "@sharadox/platform-web-library/lead-client-dialog/type";

const WORDS = LEAD_AREA_WORDS.client;

/**
 * Make a Quotation's question when a lead has no client and none has its Email: a dialog to choose one (a search of
 * the name, an email or a tax number, `party-list`, each found one with Choose) or to add the person as a new client
 * from the lead's name and Email (`party-create`, a person with the `client` role), with Cancel. A refusal stays in
 * the dialog, in words.
 *
 * @example
 * <LeadClientDialog locale="en" perform={perform} contact={asking} onDone={(partyId) => answer(partyId)} />
 */
export function LeadClientDialog({ locale, perform, contact, onDone }: LeadClientDialogProperties) {
  const [search, setSearch] = useState(contact?.name ?? contact?.email ?? "");
  const [found, setFound] = useState<readonly PartySummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Opened for another lead: the search starts from its name (its Email matched nobody).
  const [shown, setShown] = useState(contact);
  if (shown !== contact) {
    setShown(contact);
    setSearch(contact?.name ?? contact?.email ?? "");
    setFound(null);
    setError(null);
  }
  const refused = (reason: string) => setError(explainPlatformRefusal({ reason }, locale));
  const find = async () => {
    setBusy(true);
    const answer = await perform("party-list", { search: search.trim() });
    setBusy(false);
    if (isRefusal(answer)) return refused(answer.reason);
    setError(null);
    setFound((answer.result as Page<PartySummary>).items);
  };
  const add = async (form: FormData) => {
    const email = String(form.get("email")).trim();
    setBusy(true);
    const answer = await perform("party-create", {
      name: String(form.get("name")).trim(),
      kind: "person",
      roles: ["client"],
      ...(email ? { emails: [email] } : {}),
    });
    setBusy(false);
    if (isRefusal(answer)) return refused(answer.reason);
    onDone((answer.result as { partyId: string }).partyId);
  };
  return (
    <Dialog
      open={contact !== null}
      onClose={() => onDone(null)}
      title={say(WORDS.title, locale)}
      closeLabel={say(WORDS.close, locale)}
    >
      {contact && (
        <div className={styles.content} aria-busy={busy || undefined}>
          <p>{say(WORDS.text, locale)}</p>
          <form
            role="search"
            className={styles.search}
            onSubmit={(event) => {
              event.preventDefault();
              void find();
            }}
          >
            <div className={styles.field}>
              <TextField
                type="search"
                name="search"
                label={say(WORDS.search, locale)}
                hint={say(WORDS.searchHint, locale)}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Button type="submit" look="secondary" icon="search" disabled={busy}>
              {say(WORDS.search, locale)}
            </Button>
          </form>
          {found !== null &&
            (found.length === 0 ? (
              <p>{say(WORDS.none, locale)}</p>
            ) : (
              <ul className={styles.results}>
                {found.map((party) => (
                  <li key={party.id} className={styles.result}>
                    <span className={styles.words}>
                      <strong>{party.name}</strong>
                      {party.email && <small>{party.email}</small>}
                    </span>
                    <Button
                      look="primary"
                      disabled={busy}
                      aria-label={`${say(WORDS.choose, locale)} ${party.name}`}
                      onClick={() => onDone(party.id)}
                    >
                      {say(WORDS.choose, locale)}
                    </Button>
                  </li>
                ))}
              </ul>
            ))}
          <form
            className={styles.form}
            aria-label={say(WORDS.add, locale)}
            onSubmit={(event) => {
              event.preventDefault();
              void add(new FormData(event.currentTarget));
            }}
          >
            <strong>{say(WORDS.add, locale)}</strong>
            <TextField name="name" label={say(WORDS.name, locale)} defaultValue={contact.name ?? ""} required />
            <TextField name="email" type="email" label={say(WORDS.email, locale)} defaultValue={contact.email ?? ""} />
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <div className={styles.buttons}>
              <Button type="button" look="plain" onClick={() => onDone(null)}>
                {say(WORDS.cancel, locale)}
              </Button>
              <Button type="submit" look="primary" icon="plus" disabled={busy}>
                {say(WORDS.addButton, locale)}
              </Button>
            </div>
          </form>
        </div>
      )}
    </Dialog>
  );
}
