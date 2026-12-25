import { InvoiceLedger } from "@sharadox/platform-web-library/invoice-ledger";
import { readPartyNames } from "@sharadox/platform-web-library/party-name-read";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";
import { sectionTitle, WORK_AREA_WORDS, WORK_JOB_SECTIONS } from "@sharadox/platform-web-library/work-area-words";
import { WorkEntryList } from "@sharadox/platform-web-library/work-entry-list";
import { readWorkFiles } from "@sharadox/platform-web-library/work-file-read";
import { WorkFileSection } from "@sharadox/platform-web-library/work-file-section";
import { WorkItemList } from "@sharadox/platform-web-library/work-item-list";
import { writeApprovalEntries, writeDocumentEntries } from "@sharadox/platform-web-library/work-job-entry-write";
import { WorkJobStatus } from "@sharadox/platform-web-library/work-job-status";
import { WorkPaymentList } from "@sharadox/platform-web-library/work-payment-list";
import { writeVisitEntries } from "@sharadox/platform-web-library/visit-entry-write";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { ReactNode } from "react";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { Invoice } from "@sharadox/invoice-web-library/invoice/type";
import type { JobVisit } from "@sharadox/platform-web-library/visit-entry-write/type";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { WorkAccess } from "@sharadox/platform-web-library/work-access-read/type";
import type { WorkJobPageProperties } from "@sharadox/platform-web-library/work-job-page/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** One section of the page, shown only once the job is the caller's (the Status section says why not). */
function Section({
  id,
  locale,
  access,
  children,
}: {
  id: string;
  locale: PlatformLocale;
  access: Promise<WorkAccess>;
  children: ReactNode;
}) {
  const key = id as keyof typeof WORK_AREA_WORDS.description;
  return (
    <PlatformSection
      id={id}
      title={sectionTitle(WORK_JOB_SECTIONS, id, locale)}
      description={say(WORK_AREA_WORDS.description[key], locale)}
      loading={say(PLATFORM_WORDS.common.loading, locale)}
      unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
    >
      <WorkSignInGate locale={locale} access={access} quiet>
        {children}
      </WorkSignInGate>
    </PlatformSection>
  );
}

/**
 * A client's job (`/<locale>/work/<job id>`), for the site's route: Status (state, start, estimated finish, a progress
 * bar of the tasks done over all), Pieces (each with its steps done and to do and what it waits for, in the client's
 * words), Approvals (each opening its page), Payments (paid, owed, Pay), Invoices (to download), Visits (each
 * appointment on the company's clock; one waiting for a choice leads to its page), Documents (the job's quotations
 * and the terms accepted) and Files (the job's, its pieces' and approvals' photos and documents, and Add Files for the
 * client's own: `WorkFileSection`, read by `readWorkFiles` through `file-list` and `file-read`). Reads, through the registry's `own-work` operations: `job-read`, `item-list`,
 * `approval-list`, the job's own `job-payment-request-list`, `job-invoice-list` (its client named by `party-read`) and
 * `job-appointment-list`,
 * `quotation-list` and `quotation-read` (the accepted or newest one's terms); and `task-list` and
 * `task-type-list` (the task types' names) where the account may, else the pieces alone. A visitor without a session is
 * asked to sign in; a job of someone else's says it isn't on the account.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/work/[id]/page.tsx
 * <WorkJobPage screen={screen} jobId={(await params).id} signInHref={signInAddress(path)} />
 */
export function WorkJobPage({ screen, jobId, signInHref, methods, timeZone = "UTC" }: WorkJobPageProperties) {
  const { locale, perform } = screen;
  const job = handleRejection(screen.read<Job>("job-read", { jobId }));
  const access = handleRejection(readWorkAccess(job));
  // Each section's read, only once the job is the caller's; otherwise an empty value at once, never shown (the gate
  // hides the sections), so every promise sent with the page settles and its response ends.
  const open = <Value,>(read: () => Promise<Value>, closed: Value) =>
    handleRejection(access.then((state) => (state === "open" ? read() : closed)));
  const items = open(() => screen.read<Page<Item>>("item-list", { jobId }).then((page) => page.items), []);
  const tasks = open(
    () =>
      screen.read<Page<TaskSummary>>("task-list", { jobId }).then(
        (page) => page.items,
        () => null,
      ),
    null,
  );
  const taskTypes = open(
    () =>
      screen.read<Page<{ id: string; name: string }>>("task-type-list", { locale }).then(
        (page) => Object.fromEntries(page.items.map((type) => [type.id, type.name])),
        () => ({}),
      ),
    {},
  );
  const approvalList = open(
    () => screen.read<Page<ApprovalSummary>>("approval-list", { jobId }).then((page) => page.items),
    [],
  );
  const approvals = handleRejection(approvalList.then((list) => writeApprovalEntries(list, locale)));
  const files = open(
    () =>
      Promise.all([items, approvalList]).then(([pieces, list]) =>
        readWorkFiles(screen, { jobId, items: pieces, approvals: list }),
      ),
    [],
  );
  const requests = open(
    () =>
      screen
        .read<Page<{ request: ShownPaymentRequest }>>("job-payment-request-list", { jobId })
        .then((page) => page.items.map(({ request }) => request)),
    [],
  );
  const invoices = open(
    () =>
      // One page with all of them (`{ items, nextCursor: null }`); an invoice is its summary and its lines.
      screen.read<Page<Invoice>>("job-invoice-list", { jobId }),
    { items: [], nextCursor: null },
  );
  // The client's own name in the invoices' Client column (their Party, which the client may read).
  const invoiceNames = handleRejection(
    invoices.then((page) =>
      readPartyNames(
        screen,
        page.items.map((invoice) => invoice.customerPartyId),
      ),
    ),
  );
  const visits = open(
    () =>
      Promise.all([
        screen.read<Page<JobVisit>>("job-appointment-list", { jobId }).then((page) => page.items),
        tasks,
        taskTypes,
      ]).then(([list, jobTasks, names]) =>
        writeVisitEntries(list, locale, {
          timeZone,
          tasks: jobTasks,
          taskTypes: names,
          chooseHref: (appointmentId) => `/${locale}/appointment/${appointmentId}`,
        }),
      ),
    [],
  );
  const documents = open(
    () =>
      screen.read<Page<QuotationSummary>>("quotation-list", { jobId }).then(async (page) => {
        const chosen = page.items.find((quotation) => quotation.state === "accepted") ?? page.items[0];
        const withTerms = chosen
          ? await screen.read<Quotation>("quotation-read", { quotationId: chosen.id }).catch(() => null)
          : null;
        return writeDocumentEntries(page.items, withTerms, locale, screen.numberingStyle);
      }),
    [],
  );
  const empty = WORK_AREA_WORDS.empty;
  return (
    <>
      <PageFollower />
      <PlatformSection
        id="status"
        title={sectionTitle(WORK_JOB_SECTIONS, "status", locale)}
        description={null}
        hideTitle
        loading={say(PLATFORM_WORDS.common.loading, locale)}
        unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
      >
        <WorkSignInGate locale={locale} access={access} signInHref={signInHref}>
          <WorkJobStatus locale={locale} job={job} />
        </WorkSignInGate>
      </PlatformSection>
      <Section id="item" locale={locale} access={access}>
        <WorkItemList locale={locale} items={items} tasks={tasks} taskTypes={taskTypes} />
      </Section>
      <Section id="approval" locale={locale} access={access}>
        <WorkEntryList
          locale={locale}
          label={say(WORK_AREA_WORDS.section.approval, locale)}
          entries={approvals}
          empty={{ title: say(empty.approval, locale), text: say(empty.approvalText, locale) }}
        />
      </Section>
      <Section id="payment" locale={locale} access={access}>
        <WorkPaymentList
          locale={locale}
          perform={perform}
          requests={requests}
          methods={methods}
          {...(screen.numberingStyle ? { numberingStyle: screen.numberingStyle } : {})}
        />
      </Section>
      <Section id="invoice" locale={locale} access={access}>
        <InvoiceLedger
          locale={locale}
          perform={perform}
          invoices={invoices}
          filter={{}}
          names={invoiceNames}
          caption={say(WORK_AREA_WORDS.section.invoice, locale)}
          empty={{ title: say(empty.invoice, locale), text: say(empty.invoiceText, locale) }}
        />
      </Section>
      <Section id="visits" locale={locale} access={access}>
        <WorkEntryList
          locale={locale}
          label={say(WORK_AREA_WORDS.section.visits, locale)}
          entries={visits}
          empty={{ title: say(empty.visits, locale), text: say(empty.visitsText, locale) }}
        />
      </Section>
      <Section id="document" locale={locale} access={access}>
        <WorkEntryList
          locale={locale}
          label={say(WORK_AREA_WORDS.section.document, locale)}
          entries={documents}
          empty={{ title: say(empty.document, locale), text: say(empty.documentText, locale) }}
        />
      </Section>
      <Section id="file" locale={locale} access={access}>
        <WorkFileSection locale={locale} perform={perform} groups={files} />
      </Section>
    </>
  );
}
