import { Suspense } from "react";
import { LeadAddView } from "@sharadox/platform-web-library/lead-add-view";
import { LeadListView } from "@sharadox/platform-web-library/lead-list-view";
import { readPartyNames } from "@sharadox/platform-web-library/party-name-read";
import { nameLeads } from "@sharadox/platform-web-library/lead-view-read";
import { readLeadRequestNames } from "@sharadox/platform-web-library/lead-request-name-read";
import { LEAD_SECTIONS } from "@sharadox/platform-web-library/lead-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { LeadState, LeadSummary } from "@sharadox/lead-web-library/lead-query/type";
import type { LeadPageProperties } from "@sharadox/platform-web-library/lead-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { MayShow } from "@sharadox/platform-web-library/may-show";

/** What a list the account may not read holds instead, never asked. */
const NO_LEADS: Page<LeadSummary> = { items: [], nextCursor: null };

/**
 * The Leads area's page body (`/<locale>/lead`): Add Lead first, then New, Following Up, Quoted and Lost
 * (`LEAD_SECTIONS`), each its state's leads (`lead-list`, with each Party's name from `party-read`, and the booking
 * form's lines and requests in the screen's language, from the configuration's words: `readLeadRequestNames`) on
 * lead-web-library's cards, with Make a Quotation (the client and a draft job, the lead linked, then the job's page),
 * Follow Up and Lost for an account that may change leads.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/lead/page.tsx
 * <LeadPage screen={screen} timeZone="Europe/Lisbon" />
 */
export function LeadPage({ screen, timeZone, now = new Date() }: LeadPageProperties) {
  const { locale, perform } = screen;
  // The booking form's requests named in the locale, whatever language wrote them.
  const requests = readLeadRequestNames(screen.allWords ?? { [locale]: screen.words }, locale);
  const writable = screen.may("lead", "write");
  // The lists only for an account that may read leads: otherwise hidden, each an empty page never asked.
  const readable = screen.may("lead", "read");
  const quotable = Promise.all([screen.may("client", "write"), screen.may("job", "create")]).then((ways) =>
    ways.every(Boolean),
  );
  /** A page of a state's leads with their Parties' names, each Party read once (`readPartyNames`). */
  const named = async (page: Page<LeadSummary>) => {
    const names = await readPartyNames(
      screen,
      page.items.flatMap(({ partyId }) => (partyId ? [partyId] : [])),
    );
    return nameLeads(page, async (partyId) => names[partyId] ?? null, locale, requests);
  };
  return (
    <>
      <PageFollower />
      <div className={styles.add}>
        <Suspense>
          <LeadAddView locale={locale} allowed={screen.may("lead", "create")} perform={perform} />
        </Suspense>
      </div>
      {LEAD_SECTIONS.map(({ key, label }) => (
        <MayShow key={key} allowed={readable} loading={say(PLATFORM_WORDS.common.loading, locale)}>
          <PlatformSection
            id={key}
            title={say(label, locale)}
            description={null}
            untitled
            loading={say(PLATFORM_WORDS.common.loading, locale)}
            unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
          >
            <LeadListView
              locale={locale}
              state={key as LeadState}
              timeZone={timeZone}
              now={now}
              leads={readAllowed(
                readable,
                () => screen.read<Page<LeadSummary>>("lead-list", { state: key }),
                NO_LEADS,
              ).then(named)}
              writable={writable}
              quotable={quotable}
              perform={perform}
              requests={requests}
            />
          </PlatformSection>
        </MayShow>
      ))}
    </>
  );
}
