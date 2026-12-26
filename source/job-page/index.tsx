import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { JobApprovalSection } from "@sharadox/platform-web-library/job-approval-section";
import { JobInvoiceSection } from "@sharadox/platform-web-library/job-invoice-section";
import { JobItemList } from "@sharadox/platform-web-library/job-item-list";
import { JobPaymentSection } from "@sharadox/platform-web-library/job-payment-section";
import { JobQuotationSection } from "@sharadox/platform-web-library/job-quotation-section";
import { quiet } from "@sharadox/platform-web-library/job-read";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import { JobReferralAction } from "@sharadox/platform-web-library/job-referral-action";
import { JobNoteList } from "@sharadox/platform-web-library/job-note-list";
import { JobDetail } from "@sharadox/platform-web-library/job-detail";
import { JobHistory } from "@sharadox/platform-web-library/job-history";
import { JobMaterialList } from "@sharadox/platform-web-library/job-material-list";
import { JobSummary, JobSummaryFallback } from "@sharadox/platform-web-library/job-summary";
import { JobTaskList, JobTaskListFallback } from "@sharadox/platform-web-library/job-task-list";
import { JobTimeSection } from "@sharadox/platform-web-library/job-time-section";
import { CommissionLedger } from "@sharadox/platform-web-library/commission-ledger";
import { writeVisitEntries } from "@sharadox/platform-web-library/visit-entry-write";
import { WorkEntryList } from "@sharadox/platform-web-library/work-entry-list";
import { configurationName, JOB_SECTIONS, JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";
import { readPartyNames } from "@sharadox/platform-web-library/party-name-read";
import { readShownMaterials } from "@sharadox/platform-web-library/feed-material-read";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { ReactNode } from "react";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";
import type { JobHistoryEntry } from "@sharadox/platform-web-library/job-history/type";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { Invoice } from "@sharadox/invoice-web-library/invoice/type";
import type { Commission, ReferralCode } from "@sharadox/referral-web-library/referral/type";
import type { JobVisit } from "@sharadox/platform-web-library/visit-entry-write/type";
import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { ChangeOrder } from "@sharadox/work-web-library/change-order/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { JobApprovalEntry } from "@sharadox/platform-web-library/job-approval-section/type";
import type { JobPageProperties } from "@sharadox/platform-web-library/job-page/type";
import type { JobRead } from "@sharadox/platform-web-library/job-read/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { StockItemName } from "@sharadox/stock-web-library/arrival-form/type";
import type { NoteEntry } from "@sharadox/platform-web-library/note-list/type";
import type { TaskNote } from "@sharadox/platform-web-library/feed-note-read/type";

/** What a list the account may not read holds instead, never asked. */
const NO_PAGE: Page<never> = { items: [], nextCursor: null };

/** A job's page's sections, in order, with the way each needs (`JOB_SECTIONS` of `job-words`, the shell's too). */
export { JOB_SECTIONS };

/** What every part of the job's and an item's pages read about the job, each on its way. */
export function readJobParts(screen: PlatformScreen, id: string) {
  const read: JobRead = screen.read;
  const job = quiet(read<Job>("job-read", { jobId: id }));
  const jobId = quiet(job.then((value) => value.id));
  return {
    job,
    jobId,
    client: quiet(job.then((value) => read<JobClient>("party-read", { partyId: value.clientPartyId }))),
    tasks: quiet(jobId.then((id) => read<Page<TaskSummary>>("task-list", { jobId: id })).then((page) => page.items)),
    // The task types' names (no operation lists the task types with their ids but the feed's names).
    taskTypes: quiet(
      readReached<{ names: { taskTypes: Record<string, string> } }>(
        screen,
        "feed-read",
        { locale: screen.locale },
        { names: { taskTypes: {} } },
      ).then(
        (feed) => feed.names.taskTypes,
        () => ({}),
      ),
    ),
    // Null while an item has no price (`item-unpriced`), or when the account can't read the totals.
    totals: quiet(
      jobId
        .then((id) => readReached<JobTotals | null>(screen, "job-total-read", { jobId: id }, null))
        .catch(() => null),
    ),
    // The job's notes with their authors; null when the account may not read them (its own then show, unsigned).
    jobNotes: quiet(
      jobId
        .then((id) => readReached<Page<NoteEntry> | null>(screen, "job-note-list", { jobId: id }, null))
        .then((page): readonly NoteEntry[] | null => page?.items ?? null)
        .catch(() => null),
    ),
  };
}

/**
 * What a job's or an item's task list shows under each task: its notes with their authors, its materials, and the
 * catalogue Add Material chooses from (none for an account that can't read the stock); each read only when the account
 * may do it (`readReached`), and each refused read shows none.
 */
export function readTaskExtras(screen: PlatformScreen, target: Promise<{ jobId: string } | { itemId: string }>) {
  return {
    notes: quiet(
      target
        .then((input) => readReached<Page<TaskNote>>(screen, "task-note-list", input, NO_PAGE))
        .then((page) => page.items)
        .catch((): TaskNote[] => []),
    ),
    materials: quiet(
      readAllowed(
        screen.mayRead?.("task-material-list") ?? true,
        () => target.then((input) => readShownMaterials(screen, input)),
        {},
      ).catch(() => ({})),
    ),
    stockItems: quiet(
      readReached<Page<StockItemName>>(screen, "stock-item-list", { limit: 100 }, NO_PAGE)
        .then((page) => page.items)
        .catch((): StockItemName[] => []),
    ),
  };
}

/** Each section's line under its title (Summary has none: its title is hidden, the header names the job). */
const SECTION_TEXT: Readonly<Record<string, PlatformText>> = {
  items: JOB_WORDS.sectionText.items,
  "job-tasks": JOB_WORDS.sectionText.jobTasks,
  quotations: JOB_WORDS.sectionText.quotations,
  approvals: JOB_WORDS.sectionText.approvals,
  payments: JOB_WORDS.sectionText.payments,
  invoices: JOB_WORDS.sectionText.invoices,
  visits: JOB_WORDS.sectionText.visits,
  referral: JOB_WORDS.sectionText.referral,
  time: JOB_WORDS.sectionText.time,
};

/** One section, its words from the job's words. */
function Section({
  screen,
  id,
  fallback,
  unavailable,
  children,
}: {
  screen: PlatformScreen;
  id: string;
  fallback?: ReactNode;
  unavailable?: string;
  children: ReactNode;
}) {
  const { locale } = screen;
  const label = JOB_SECTIONS.find((section) => section.key === id)!.label;
  const text = SECTION_TEXT[id];
  return (
    <PlatformSection
      id={id}
      title={say(label, locale)}
      description={text ? say(text, locale) : null}
      {...(id === "summary" ? { hideTitle: true } : {})}
      loading={say(PLATFORM_WORDS.common.loading, locale)}
      unavailable={unavailable ?? say(PLATFORM_WORDS.common.unavailable, locale)}
      fallback={fallback ?? <Skeleton label={say(PLATFORM_WORDS.common.loading, locale)} shape="card" />}
    >
      {children}
    </PlatformSection>
  );
}

/** A section only for an account that may. */
function Gated({ allowed, loading, children }: { allowed: Promise<boolean>; loading: string; children: ReactNode }) {
  return (
    <MayShow allowed={allowed} loading={loading}>
      {children}
    </MayShow>
  );
}

/**
 * One job's page (`/<locale>/job/<jobId>`, showing its number): Summary (client, state, dates and priority, and the
 * address with Change Address, editable; an account that can't read the client sees the job without it),
 * Items (each with its tasks as small chips and its price), Job Tasks (Add Task), Quotations (versions, Send,
 * Withdraw, and the lines in the `QuotationEditor`), Approvals and Change Orders, Payments (the job's own requests and
 * the payments made to them), Invoices (the job's own), Visits (its appointments, on the company's clock), Referral
 * (the code that brought it, how it arrived, and the commission it earns, with Set Code or Remove Code before
 * acceptance: `job-referral-set`, `job-referral-delete`) and Time; the last seven only for an
 * account with their way. Each section reads in its own `Suspense`, its real card meanwhile. It follows what others
 * change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen), so a client's acceptance
 * shows without a reload. History, Files, and Time
 * and Profit aren't drawn here.
 *
 * Reads `job-read`, `party-read`, `item-list`, `task-list`, `feed-read` (the
 * task types' names), `job-total-read`, `configuration-read`, `quotation-list`, `approval-list`, `approval-read`,
 * `change-order-read`, `job-payment-request-list`, `payment-list` (the client's, kept to this job's requests),
 * `job-invoice-list`, `job-appointment-list`, `job-referral-read`, `time-entry-list`; the job's notes under its summary
 * with their authors (`job-note-list`), with Add Note (`job-note-add`, the workshop's too on a job it works on); under
 * each job task its materials and notes (`task-material-list`, `task-note-list`) and Add Material (`stock-item-list`,
 * `task-material-add`). A section's reads start only once the account may do its way (`screen.may`, asked once per
 * request), so a role never asks what it can't read: a worker's page asks none of the quotation, approval, payment,
 * invoice, visit, referral, time or configuration reads (`configuration-read` needs `quotation:read` and
 * `configuration:read`).
 *
 * @example
 * // src/app/[locale]/(platform)/job/[id]/page.tsx
 * return <JobPage screen={screen} jobId={id} currency="EUR" validityDays={30} />;
 */
export function JobPage({ screen, jobId: id, currency, validityDays, timeZone = "UTC", closures }: JobPageProperties) {
  const { locale, perform, words } = screen;
  const read: JobRead = screen.read;
  const { job, jobId, client, tasks, taskTypes, totals, jobNotes } = readJobParts(screen, id);
  const extras = readTaskExtras(
    screen,
    jobId.then((value) => ({ jobId: value })),
  );
  /**
   * Starts a read only once the caller may do every way it needs (the screen's memory asks each way once), so a role
   * never asks what it can't read: otherwise its section is hidden and it holds `empty`, never a refusal sent with the
   * page (an error the browser gets and the server logs on every visit).
   */
  const allowed = <Result,>(ways: [string, "read"][], start: () => Promise<Result>, empty: Result) =>
    quiet(
      readAllowed(
        Promise.all(ways.map(([action, way]) => screen.may(action, way))).then((answers) => answers.every(Boolean)),
        start,
        empty,
      ),
    );
  const items = quiet(jobId.then((id) => read<Page<Item>>("item-list", { jobId: id })).then((page) => page.items));
  const clientPartyId = quiet(job.then((value) => value.clientPartyId));
  const quotations = allowed(
    [["quotation", "read"]],
    () => jobId.then((id) => read<Page<QuotationSummary>>("quotation-list", { jobId: id })).then((page) => page.items),
    [],
  );
  // The item types are only the Quotations section's.
  const itemTypes = allowed(
    [
      ["quotation", "read"],
      ["configuration", "read"],
    ],
    () =>
      read<{ itemTypes: { identifier: string }[] }>("configuration-read").then((configuration) =>
        configuration.itemTypes.map(({ identifier }) => ({
          identifier,
          name: configurationName(words, "item_type", identifier),
        })),
      ),
    [],
  );
  const approvals = allowed(
    [["approval", "read"]],
    () =>
      jobId
        .then((id) => read<Page<ApprovalSummary>>("approval-list", { jobId: id }))
        .then((page) =>
          Promise.all(
            page.items.map(async (summary): Promise<JobApprovalEntry> => ({
              approval: await read("approval-read", { approvalId: summary.id }),
              changeOrder: summary.changeOrderId
                ? await read<ChangeOrder>("change-order-read", { changeOrderId: summary.changeOrderId })
                : null,
            })),
          ),
        ),
    [],
  );
  const requests = allowed(
    [["payment-request", "read"]],
    () =>
      jobId
        .then((id) => read<Page<{ request: PaymentRequest }>>("job-payment-request-list", { jobId: id }))
        .then((page) => page.items.map(({ request }) => request)),
    [],
  );
  // Who may pay the job, for Record Payment: its client first, then its requests' other payers, each named.
  const payers = quiet(
    Promise.all([clientPartyId, requests]).then(async ([client, own]) => {
      const partyIds = [...new Set([client, ...own.map((request) => request.payerPartyId)])];
      const names = await readPartyNames(screen, partyIds);
      // Those whose names can't be read aren't offered.
      return partyIds
        .filter((partyId) => Object.hasOwn(names, partyId))
        .map((partyId) => ({ partyId, name: names[partyId]! }));
    }),
  );
  // The client's payments that paid this job's requests (no operation lists one job's payments).
  // Read only with the Payments section (`payment-request:read`) and when the account may list payments.
  const payments = quiet(
    Promise.all([
      requests,
      allowed(
        [["payment-request", "read"]],
        () =>
          clientPartyId.then((payerPartyId) =>
            readReached<Page<Payment>>(screen, "payment-list", { payerPartyId, limit: 100 }, NO_PAGE),
          ),
        NO_PAGE,
      ),
    ]).then(([own, page]) => {
      const ids = new Set(own.map(({ id }) => id));
      return page.items.filter((payment) =>
        payment.allocations.some((allocation) => ids.has(allocation.paymentRequestId)),
      );
    }),
  );
  const invoices = allowed(
    [["invoice", "read"]],
    () =>
      jobId
        // One page with all of them (`{ items, nextCursor: null }`); an invoice is its summary and its lines.
        .then((id) => read<Page<Invoice>>("job-invoice-list", { jobId: id })),
    NO_PAGE,
  );
  const visits = quiet(
    Promise.all([
      allowed(
        [["appointment", "read"]],
        () =>
          jobId.then((id) => read<Page<JobVisit>>("job-appointment-list", { jobId: id })).then((page) => page.items),
        [],
      ),
      tasks.catch(() => null),
      taskTypes,
    ]).then(([list, jobTasks, names]) =>
      writeVisitEntries(list, locale, { timeZone, tasks: jobTasks, taskTypes: names }),
    ),
  );
  const referral = allowed(
    [["referral", "read"]],
    () =>
      jobId.then((id) =>
        read<{ arrived: "link" | "coupon" | "manual"; code: ReferralCode; commission: Commission | null } | null>(
          "job-referral-read",
          { jobId: id },
        ),
      ),
    null,
  );
  const time = allowed(
    [["time-entry", "read"]],
    () => jobId.then((id) => read<Page<TimeEntry>>("time-entry-list", { jobId: id })).then((page) => page.items),
    [],
  );
  const may = (action: string, way: "create" | "read" | "write" | "delete") => quiet(screen.may(action, way));
  const loading = say(PLATFORM_WORDS.common.loading, locale);
  const history = allowed(
    [["report", "read"]],
    () => jobId.then((id) => read<readonly JobHistoryEntry[]>("job-history-read", { jobId: id })),
    [],
  );
  const anyOf = (ways: [string, "read" | "write"][]) =>
    quiet(Promise.all(ways.map(([action, way]) => screen.may(action, way))).then((answers) => answers.some(Boolean)));
  const ways = quiet(
    Promise.all([
      anyOf([
        ["quotation", "read"],
        ["approval", "read"],
        ["payment-request", "read"],
        ["invoice", "read"],
        ["referral", "read"],
      ]),
      anyOf([
        ["report", "read"],
        ["time-entry", "read"],
      ]),
      anyOf([
        ["job", "write"],
        ["assigned-task", "write"],
      ]),
      anyOf([["job", "write"]]),
    ]).then(([money, history, note, write]) => ({ money, history, note, write })),
  );
  return (
    <>
      <PageFollower />
      <JobDetail
        locale={locale}
        perform={perform}
        job={quiet(job.catch(() => null))}
        client={quiet(client.catch(() => null))}
        ways={ways}
        panels={{
          overview: (
            <>
              <Section
                screen={screen}
                id="summary"
                fallback={<JobSummaryFallback locale={locale} heading={false} />}
                unavailable={say(JOB_WORDS.summary.notFound, locale)}
              >
                <JobSummary
                  locale={locale}
                  perform={perform}
                  job={job}
                  // An account that can't read the client (the workshop's) still sees the job, the client left out.
                  client={quiet(client.catch(() => null))}
                  mayPlan={may("priority", "write")}
                  mayWrite={may("job", "write")}
                  heading={false}
                />
              </Section>
              <Section screen={screen} id="items">
                <JobItemList
                  locale={locale}
                  jobId={id}
                  items={items}
                  tasks={tasks}
                  totals={totals}
                  taskTypes={taskTypes}
                  words={words}
                />
              </Section>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("appointment", "read")}>
                <Section screen={screen} id="visits">
                  <WorkEntryList
                    locale={locale}
                    label={say(JOB_WORDS.section.visits, locale)}
                    entries={visits}
                    empty={{ title: say(JOB_WORDS.visit.empty, locale), text: say(JOB_WORDS.visit.emptyText, locale) }}
                  />
                </Section>
              </Gated>
            </>
          ),
          tasks: (
            <>
              <Section screen={screen} id="job-tasks" fallback={<JobTaskListFallback locale={locale} />}>
                <JobTaskList
                  locale={locale}
                  perform={perform}
                  jobId={jobId}
                  tasks={tasks}
                  taskTypes={taskTypes}
                  mayCreate={may("task", "create")}
                  mayWrite={may("task", "write")}
                  {...extras}
                />
              </Section>
            </>
          ),
          materials: (
            <>
              <PlatformSection
                id="materials"
                title={say(JOB_WORDS.material.title, locale)}
                description={say(JOB_WORDS.material.description, locale)}
                loading={loading}
                unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
              >
                <JobMaterialList
                  locale={locale}
                  materials={extras.materials}
                  tasks={quiet(tasks.catch(() => []))}
                  taskTypes={taskTypes}
                />
              </PlatformSection>
            </>
          ),
          money: (
            <>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("quotation", "read")}>
                <Section screen={screen} id="quotations">
                  <JobQuotationSection
                    locale={locale}
                    {...(screen.numberingStyle ? { numberingStyle: screen.numberingStyle } : {})}
                    perform={perform}
                    currency={currency}
                    validityDays={validityDays}
                    job={job}
                    quotations={quotations}
                    items={items}
                    totals={totals}
                    itemTypes={itemTypes}
                    mayWrite={may("quotation", "write")}
                  />
                </Section>
              </Gated>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("approval", "read")}>
                <Section screen={screen} id="approvals">
                  <JobApprovalSection
                    locale={locale}
                    perform={perform}
                    jobId={jobId}
                    approvals={approvals}
                    mayCreate={may("approval", "create")}
                    mayWrite={may("approval", "write")}
                  />
                </Section>
              </Gated>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("payment-request", "read")}>
                <Section screen={screen} id="payments">
                  <JobPaymentSection
                    locale={locale}
                    perform={perform}
                    currency={currency}
                    requests={requests}
                    payments={payments}
                    maySend={may("payment-request", "write")}
                    mayCancel={may("payment-request", "delete")}
                    mayRefund={may("payment", "delete")}
                    mayRecord={may("payment", "create")}
                    mayCreate={may("payment-request", "create")}
                    jobId={id}
                    timeZone={timeZone}
                    {...(closures ? { closures } : {})}
                    payers={payers}
                  />
                </Section>
              </Gated>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("invoice", "read")}>
                <Section screen={screen} id="invoices">
                  <JobInvoiceSection locale={locale} invoices={invoices} />
                </Section>
              </Gated>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("referral", "read")}>
                <Section screen={screen} id="referral">
                  <JobReferralAction
                    locale={locale}
                    perform={perform}
                    job={job}
                    hasCode={quiet(referral.then((found) => found !== null))}
                    mayWrite={quiet(
                      Promise.all([may("referral", "write"), may("job", "write")]).then((ways) => ways.some(Boolean)),
                    )}
                  />
                  <WorkEntryList
                    locale={locale}
                    label={say(JOB_WORDS.section.referral, locale)}
                    entries={quiet(
                      referral.then((found) =>
                        found
                          ? [
                              {
                                key: found.code.id,
                                title: found.code.code,
                                state: {
                                  text: say(JOB_WORDS.referral.arrived[found.arrived], locale),
                                  tone: "neutral" as const,
                                },
                              },
                            ]
                          : [],
                      ),
                    )}
                    empty={{
                      title: say(JOB_WORDS.referral.none, locale),
                      text: say(JOB_WORDS.referral.noneText, locale),
                    }}
                  />
                  <CommissionLedger
                    locale={locale}
                    commissions={quiet(referral.then((found) => (found?.commission ? [found.commission] : [])))}
                  />
                </Section>
              </Gated>
            </>
          ),
          notes: (
            <>
              <PlatformSection
                id="notes"
                title={say(JOB_WORDS.note.notes, locale)}
                description={null}
                hideTitle
                loading={loading}
                unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
              >
                <JobNoteList
                  locale={locale}
                  perform={perform}
                  job={job}
                  notes={jobNotes}
                  mayAdd={quiet(
                    Promise.all([may("job", "write"), may("assigned-task", "write")]).then((ways) =>
                      ways.some(Boolean),
                    ),
                  )}
                />
              </PlatformSection>
            </>
          ),
          history: (
            <>
              <Gated loading={loading} allowed={may("report", "read")}>
                <PlatformSection
                  id="history"
                  title={say(JOB_WORDS.history.title, locale)}
                  description={say(JOB_WORDS.history.description, locale)}
                  loading={loading}
                  unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
                >
                  <JobHistory locale={locale} entries={history} timeZone={timeZone} />
                </PlatformSection>
              </Gated>
              <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("time-entry", "read")}>
                <Section screen={screen} id="time">
                  <JobTimeSection
                    locale={locale}
                    timeZone={timeZone}
                    entries={time}
                    tasks={tasks}
                    taskTypes={taskTypes}
                  />
                </Section>
              </Gated>
            </>
          ),
        }}
      />
    </>
  );
}
