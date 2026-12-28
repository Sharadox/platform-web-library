import { zonedParts } from "@sharadox/time-web-library/zoned-time";
import { ClientAccountView } from "@sharadox/platform-web-library/client-account-view";
import { ClientDetailView } from "@sharadox/platform-web-library/client-detail-view";
import { ClientJobList } from "@sharadox/platform-web-library/client-job-list";
import { ClientNoteView } from "@sharadox/platform-web-library/client-note-view";
import { ClientPaymentView } from "@sharadox/platform-web-library/client-payment-view";
import { CLIENT_SECTIONS } from "@sharadox/platform-web-library/client-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { readScreenWays } from "@sharadox/platform-web-library/screen-way-read";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { ReactNode } from "react";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { Party } from "@sharadox/party-web-library/party/type";
import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { ClientPageProperties } from "@sharadox/platform-web-library/client-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/**
 * One party's page body (`/<locale>/client/<id>`): Details (party-web-library's details card: name, tax number,
 * emails, telephones, addresses; Edit, then Save and Cancel), Account (linked or not; Link by the Account's ID and
 * Unlink), Jobs (each leading to `/<locale>/job/<id>`), Payments (its requests and payments, read-only) and
 * Notes (`CLIENT_SECTIONS`). The party is read once (`party-read`) for the three sections that show it; every other
 * section reads only what the account may read (`job-list`, `payment-request-list`, `payment-list` of the party).
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/client/[id]/page.tsx
 * <ClientPage screen={screen} partyId={(await params).id} timeZone="Europe/Lisbon" currency="EUR" />
 */
export function ClientPage({ screen, partyId, timeZone, currency, now = new Date() }: ClientPageProperties) {
  const { locale, perform } = screen;
  const party = screen.read<Party>("party-read", { partyId });
  const gated = <Result,>(action: string, read: () => Promise<Result>, otherwise: Result) => {
    const allowed = screen.may(action, "read");
    return { allowed, data: allowed.then((may) => (may ? read() : otherwise)) };
  };
  const writable = readScreenWays(screen, {
    write: ["client", "supplier", "referral"].map((action) => ({ action, way: "write" as const })),
  }).then(({ write }) => write);
  const empty = { items: [], nextCursor: null };
  const jobs = gated("job", () => screen.read<Page<JobSummary>>("job-list", { clientPartyId: partyId }), empty);
  const requests = gated(
    "payment-request",
    () =>
      screen.read<Page<PaymentRequest>>("payment-request-list", { payerPartyId: partyId }).then(({ items }) => items),
    [] as PaymentRequest[],
  );
  const payments = gated(
    "payment",
    () => screen.read<Page<Payment>>("payment-list", { payerPartyId: partyId }).then(({ items }) => items),
    [] as Payment[],
  );
  const contents: Record<string, ReactNode> = {
    details: <ClientDetailView locale={locale} party={party} perform={perform} />,
    account: <ClientAccountView locale={locale} party={party} writable={writable} perform={perform} />,
    jobs: (
      <ClientJobList
        locale={locale}
        clientPartyId={partyId}
        allowed={jobs.allowed}
        jobs={jobs.data}
        perform={perform}
      />
    ),
    payments: (
      <ClientPaymentView
        locale={locale}
        currency={currency}
        today={zonedParts(now, timeZone).date}
        timeZone={timeZone}
        requestsAllowed={requests.allowed}
        requests={requests.data}
        paymentsAllowed={payments.allowed}
        payments={payments.data}
        {...(screen.numberingStyle ? { numberingStyle: screen.numberingStyle } : {})}
      />
    ),
    notes: <ClientNoteView locale={locale} party={party} partyId={partyId} timeZone={timeZone} perform={perform} />,
  };
  return (
    <>
      <PageFollower />
      {CLIENT_SECTIONS.map((section) => (
        <PlatformSection
          key={section.key}
          id={section.key}
          title={say(section.label, locale)}
          description={say(section.text, locale)}
          loading={say(PLATFORM_WORDS.common.loading, locale)}
          unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
        >
          {contents[section.key]}
        </PlatformSection>
      ))}
    </>
  );
}
