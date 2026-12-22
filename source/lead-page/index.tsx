import { Suspense } from "react";
import { LeadAddView } from "@sharadox/platform-web-library/lead-add-view";
import { LeadListView } from "@sharadox/platform-web-library/lead-list-view";
import { nameLeads } from "@sharadox/platform-web-library/lead-view-read";
import { LEAD_SECTIONS } from "@sharadox/platform-web-library/lead-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { LeadState, LeadSummary } from "@sharadox/lead-web-library/lead-query/type";
import type { Party } from "@sharadox/party-web-library/party/type";
import type { LeadPageProperties } from "@sharadox/platform-web-library/lead-page/type";

/**
 * The Leads area's page body (`/<locale>/lead`): Add Lead first, then New, Following Up, Quoted and Lost
 * (`LEAD_SECTIONS`), each its state's leads (`lead-list`, with each Party's name from `party-read`) on
 * lead-web-library's cards, with Make a Quotation (the client and a draft job, the lead linked, then the job's page),
 * Follow Up and Lost for an account that may change leads.
 *
 * @example
 * // src/app/[locale]/(platform)/lead/page.tsx
 * <LeadPage screen={screen} timeZone="Europe/Lisbon" />
 */
export function LeadPage({ screen, timeZone, now = new Date() }: LeadPageProperties) {
  const { locale, perform } = screen;
  const writable = screen.may("lead", "write");
  const quotable = Promise.all([screen.may("client", "write"), screen.may("job", "create")]).then((ways) =>
    ways.every(Boolean),
  );
  const readName = (partyId: string) =>
    screen.read<Party>("party-read", { partyId }).then(
      ({ name }) => name,
      () => null,
    );
  return (
    <>
      <div className={styles.add}>
        <Suspense>
          <LeadAddView locale={locale} allowed={screen.may("lead", "create")} perform={perform} />
        </Suspense>
      </div>
      {LEAD_SECTIONS.map(({ key, label }) => (
        <PlatformSection
          key={key}
          id={key}
          title={say(label, locale)}
          hideTitle
          loading={say(PLATFORM_WORDS.common.loading, locale)}
          unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
        >
          <LeadListView
            locale={locale}
            state={key as LeadState}
            timeZone={timeZone}
            now={now}
            leads={screen
              .read<Page<LeadSummary>>("lead-list", { state: key })
              .then((page) => nameLeads(page, readName))}
            writable={writable}
            quotable={quotable}
            perform={perform}
          />
        </PlatformSection>
      ))}
    </>
  );
}
