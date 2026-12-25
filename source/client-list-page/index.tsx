import { Suspense } from "react";
import { ClientAdd } from "@sharadox/platform-web-library/client-add";
import { ClientSearch } from "@sharadox/platform-web-library/client-search";
import { CLIENT_LIST_SECTIONS } from "@sharadox/platform-web-library/client-words";
import { PartyListView } from "@sharadox/platform-web-library/party-list-view";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartyRole, PartySummary } from "@sharadox/party-web-library/party/type";
import type { ClientListPageProperties } from "@sharadox/platform-web-library/client-list-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** Each section's role and the Action that reads it (parties are the client's, the supplier's or the referral's). */
const LISTS: readonly { key: string; role: PartyRole; action: string }[] = [
  { key: "clients", role: "client", action: "client" },
  { key: "suppliers", role: "supplier", action: "supplier" },
  { key: "referrers", role: "referrer", action: "referral" },
];

const NO_PAGE: Page<PartySummary> = { items: [], nextCursor: null };

/**
 * The Clients area's page body (`/<locale>/client`): the search and Add Client, Add Supplier, Add Referrer
 * (party-web-library's `PartyForm`, with that role ticked) first,
 * then Clients, Suppliers and Referrers (`CLIENT_LIST_SECTIONS`), each its role's parties in party-web-library's
 * table, a page at a time (`party-list`, narrowed by `search`). A list the account may not read is never read and
 * says so; each Add shows only to an account that may add that role.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/client/page.tsx
 * <ClientListPage screen={screen} search={(await searchParams).search} />
 */
export function ClientListPage({ screen, search }: ClientListPageProperties) {
  const { locale, perform } = screen;
  // Each role the account may add a party with, in the lists' order: one Add button each.
  const adding = Promise.all(LISTS.map(({ action }) => screen.may(action, "create"))).then((ways) =>
    LISTS.filter((_list, index) => ways[index]).map(({ role }) => role),
  );
  const label = (key: string) => say(CLIENT_LIST_SECTIONS.find((section) => section.key === key)!.label, locale);
  return (
    <>
      <PageFollower />
      <div className={styles.toolbar}>
        <div className={styles.search}>
          <ClientSearch locale={locale} search={search} />
        </div>
        <Suspense>
          <ClientAdd locale={locale} roles={adding} perform={perform} />
        </Suspense>
      </div>
      {LISTS.map(({ key, role, action }) => {
        const allowed = screen.may(action, "read");
        const parties = allowed.then((may) =>
          may ? screen.read<Page<PartySummary>>("party-list", { role, ...(search ? { search } : {}) }) : NO_PAGE,
        );
        return (
          <PlatformSection
            key={key}
            id={key}
            title={label(key)}
            description={say(CLIENT_LIST_SECTIONS.find((section) => section.key === key)!.text, locale)}
            // The area's heading says Clients already: the first list's title is for screen readers only.
            hideTitle={key === "clients"}
            loading={say(PLATFORM_WORDS.common.loading, locale)}
            unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
          >
            <PartyListView
              locale={locale}
              role={role}
              caption={label(key)}
              allowed={allowed}
              parties={parties}
              perform={perform}
              {...(search ? { search } : {})}
            />
          </PlatformSection>
        );
      })}
    </>
  );
}
