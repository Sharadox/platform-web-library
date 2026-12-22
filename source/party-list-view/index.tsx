"use client";
import { Suspense } from "react";
import { PartyTable } from "@sharadox/party-web-library/party-table";
import { AllowedContent } from "@sharadox/platform-web-library/allowed-content";
import { performRead } from "@sharadox/platform-web-library/perform-read";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";
import type { PartyListViewProperties } from "@sharadox/platform-web-library/party-list-view/type";

/**
 * One role's parties in the Clients area (Clients, Suppliers, Referrers): party-web-library's `PartyTable`, a page
 * at a time (the next pages read through the site's action with the same role and search), each Name leading to
 * the party's page; a note in its place when the account may not read them.
 *
 * @example
 * <PartyListView locale="en" role="supplier" caption="Suppliers" allowed={allowed} parties={parties} perform={perform} />
 */
export function PartyListView({ locale, role, caption, allowed, parties, search, perform }: PartyListViewProperties) {
  const table = (
    <PartyTable
      locale={locale}
      caption={caption}
      parties={parties}
      readPartyPage={(cursor) =>
        performRead<Page<PartySummary>>(perform, "party-list", { role, ...(search ? { search } : {}), cursor })
      }
      partyHref={({ id }) => `/${locale}/client/${id}`}
    />
  );
  return (
    <Suspense fallback={table}>
      <AllowedContent allowed={allowed} notice={say(PLATFORM_WORDS.common.unreadable, locale)}>
        {table}
      </AllowedContent>
    </Suspense>
  );
}
