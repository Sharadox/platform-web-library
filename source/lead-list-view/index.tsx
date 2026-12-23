"use client";
import { Suspense, use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zonedTime } from "@sharadox/time-web-library/zoned-time";
import { LeadClientDialog } from "@sharadox/platform-web-library/lead-client-dialog";
import { LeadSection } from "@sharadox/lead-web-library/lead-section";
import { makeLeadQuotation } from "@sharadox/platform-web-library/lead-quotation-make";
import { leadScreenWords } from "@sharadox/platform-web-library/lead-words";
import { nameLeads } from "@sharadox/platform-web-library/lead-view-read";
import { performRead } from "@sharadox/platform-web-library/perform-read";
import { usePageRefresh } from "@sharadox/platform-web-library/page-refresh";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { LeadActions } from "@sharadox/lead-web-library/lead-section/type";
import type { LeadSummary } from "@sharadox/lead-web-library/lead-query/type";
import type { Party } from "@sharadox/party-web-library/party/type";
import type { LeadContact } from "@sharadox/platform-web-library/lead-contact-read/type";
import type { LeadListViewProperties } from "@sharadox/platform-web-library/lead-list-view/type";

/** The section with its buttons, once it is known what the account may do. */
function ActiveLeads({ writable, quotable, requests, ...properties }: LeadListViewProperties) {
  const { locale, state, timeZone, perform } = properties;
  const router = useRouter();
  const refresh = usePageRefresh();
  const may = use(writable);
  const mayQuote = use(quotable);
  // Make a Quotation's question for a lead without a client: who it is from, and how to answer.
  const [asking, setAsking] = useState<{ contact: LeadContact; answer: (partyId: string | null) => void } | null>(null);
  const choose = (contact: LeadContact) => new Promise<string | null>((answer) => setAsking({ contact, answer }));
  const words = useMemo(() => leadScreenWords(locale), [locale]);
  const change = async (name: string, input: unknown) => {
    const answer = await toScreenAnswer(perform(name, input));
    // The notification once the lead shows where it went.
    if (answer === null) await refresh();
    return answer;
  };
  const actions: LeadActions = may
    ? {
        ...(mayQuote
          ? {
              quote: async (leadId) => {
                const { answer, jobId } = await makeLeadQuotation(perform, locale, leadId, choose);
                if (answer === null) router.push(`/${locale}/job/${jobId}`);
                return answer;
              },
            }
          : {}),
        followUpAdd: (leadId, dueAt, noteText) => {
          const [date, time] = dueAt.split("T") as [string, string];
          return change("lead-follow-up-add", {
            leadId,
            dueAt: zonedTime(date, time, timeZone).toISOString(),
            noteText,
          });
        },
        followUpFinish: (followUpId) => change("lead-follow-up-finish", { followUpId }),
        lose: (leadId, reasonText) => change("lead-lose", { leadId, reasonText }),
      }
    : {};
  return (
    <>
      <LeadClientDialog
        locale={locale}
        perform={perform}
        contact={asking?.contact ?? null}
        onDone={(partyId) => {
          setAsking(null);
          asking?.answer(partyId);
        }}
      />
      <LeadSection
        {...properties}
        words={words}
        actions={actions}
        readLeadPage={async (cursor) =>
          nameLeads(
            await performRead<Page<LeadSummary>>(perform, "lead-list", { state, cursor }),
            (partyId) =>
              performRead<Party>(perform, "party-read", { partyId }).then(
                ({ name }) => name,
                () => null,
              ),
            locale,
            requests,
          )
        }
      />
    </>
  );
}

/**
 * One state's leads on the Leads area (New, Following Up, Quoted, Lost): lead-web-library's `LeadSection` with its
 * cards and dialogs, each lead with Make a Quotation (`makeLeadQuotation`, then the new job's page), Follow Up (a
 * date and time in the company's time zone, `lead-follow-up-add`), Follow-Up Done and Mark as Lost, for an account
 * that may change leads (Make a Quotation also needs to make clients and jobs); the page is read again after each
 * change, so a lead moves to its new state's section, and the change's notification shows once it is drawn.
 *
 * @example
 * <LeadListView locale="en" state="new" timeZone="Europe/Lisbon" now={now} leads={leads} writable={writable} quotable={quotable} perform={perform} />
 */
export function LeadListView(properties: LeadListViewProperties) {
  const { locale, state, timeZone, now, leads } = properties;
  return (
    <div className={styles.leads}>
      <Suspense
        fallback={
          <LeadSection
            locale={locale}
            state={state}
            timeZone={timeZone}
            now={now}
            leads={leads}
            words={leadScreenWords(locale)}
          />
        }
      >
        <ActiveLeads {...properties} />
      </Suspense>
    </div>
  );
}
