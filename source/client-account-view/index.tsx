"use client";
import { Suspense, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { PartyAccountCard } from "@sharadox/party-web-library/party-account-card";
import { CLIENT_WORDS } from "@sharadox/platform-web-library/client-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { placeRefusal } from "@sharadox/platform-web-library/refusal-place";
import { explainPlatformRefusal, say } from "@sharadox/platform-web-library/platform-words";
import { PARTY_WORDS } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { ClientAccountViewProperties } from "@sharadox/platform-web-library/client-account-view/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

const ACCOUNT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Link an Account: an Account's ID, linked through `party-link`, the page read again once linked. */
function AccountLink({
  locale,
  partyId,
  perform,
}: {
  locale: PlatformLocale;
  partyId: string;
  perform: ClientAccountViewProperties["perform"];
}) {
  const router = useRouter();
  const words = useMemo(
    () => ({
      edit: say(CLIENT_WORDS.link.open, locale),
      save: say(CLIENT_WORDS.link.link, locale),
      cancel: say(PARTY_WORDS.common.cancel, locale),
      saving: say(PARTY_WORDS.common.saving, locale),
      saved: say(CLIENT_WORDS.link.linked, locale),
    }),
    [locale],
  );
  return (
    <Card>
      <EditablePanel
        words={words}
        label={say(CLIENT_WORDS.link.title, locale)}
        view={say(CLIENT_WORDS.link.view, locale)}
        editLabel={say(CLIENT_WORDS.link.open, locale)}
        refusalField={placeRefusal(locale, {
          accountId: [CLIENT_WORDS.link.invalid, "account-taken", "party-linked", "input"],
        })}
        fields={(_saved, errorOn) => (
          <TextField
            name="accountId"
            label={say(CLIENT_WORDS.link.account, locale)}
            hint={say(CLIENT_WORDS.link.hint, locale)}
            autoComplete="off"
            required
            error={errorOn("accountId")}
          />
        )}
        onSave={async (form) => {
          const accountId = String(form.get("accountId")).trim();
          if (!ACCOUNT_ID.test(accountId)) return say(CLIENT_WORDS.link.invalid, locale);
          const answer = await toScreenAnswer(perform("party-link", { partyId, accountId }));
          if (answer) return explainPlatformRefusal(answer, locale);
          router.refresh();
          return null;
        }}
      />
    </Card>
  );
}

/** Link an Account, once the party is there and has none, for an account that may change it. */
function LinkWhenUnlinked({ locale, party, writable, perform }: ClientAccountViewProperties) {
  const { id, accountId } = use(party);
  if (accountId !== null || !use(writable)) return null;
  return <AccountLink locale={locale} partyId={id} perform={perform} />;
}

/** Unlink, for an account that may change the party. */
function AccountCard({ locale, party, writable, perform }: ClientAccountViewProperties) {
  const router = useRouter();
  const partyId = use(party).id;
  return (
    <PartyAccountCard
      hideTitle
      locale={locale}
      party={party}
      {...(use(writable)
        ? {
            onUnlink: async () => {
              const answer = await toScreenAnswer(perform("party-unlink", { partyId }));
              if (answer === null) router.refresh();
              return answer;
            },
          }
        : {})}
    />
  );
}

/**
 * A party's Account on its page: party-web-library's `PartyAccountCard` (Linked, or Not Linked: it links by itself
 * when they sign in with one of its emails), with Unlink (`party-unlink`), and, while none is linked, Link an
 * Account by its ID (`party-link`); both only for an account that may change the party, and the page is read again
 * once done.
 *
 * @example
 * <ClientAccountView locale="en" party={party} writable={screen.may("client", "write")} perform={perform} />
 */
export function ClientAccountView(properties: ClientAccountViewProperties) {
  return (
    <div className={styles.account}>
      <Suspense fallback={<PartyAccountCard locale={properties.locale} party={properties.party} hideTitle />}>
        <AccountCard {...properties} />
      </Suspense>
      <Suspense>
        <LinkWhenUnlinked {...properties} />
      </Suspense>
    </div>
  );
}
