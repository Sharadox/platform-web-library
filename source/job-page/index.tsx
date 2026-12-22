import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { JobApprovalSection } from "@sharadox/platform-web-library/job-approval-section";
import { JobInvoiceSection } from "@sharadox/platform-web-library/job-invoice-section";
import { JobItemList } from "@sharadox/platform-web-library/job-item-list";
import { JobPaymentSection } from "@sharadox/platform-web-library/job-payment-section";
import { JobQuotationSection } from "@sharadox/platform-web-library/job-quotation-section";
import { quiet } from "@sharadox/platform-web-library/job-read";
import { JobSummary, JobSummaryFallback } from "@sharadox/platform-web-library/job-summary";
import { JobTaskList, JobTaskListFallback } from "@sharadox/platform-web-library/job-task-list";
import { JobTimeSection } from "@sharadox/platform-web-library/job-time-section";
import { configurationName, JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { ReactNode } from "react";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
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
import type { JobPageProperties, JobPageSection } from "@sharadox/platform-web-library/job-page/type";
import type { JobRead } from "@sharadox/platform-web-library/job-read/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/** A job's page's sections, in order, with the way each needs (for the side menu, through `readPlatformWays`). */
export const JOB_SECTIONS: readonly JobPageSection[] = [
  { key: "summary", label: JOB_WORDS.section.summary },
  { key: "items", label: JOB_WORDS.section.items },
  { key: "job-tasks", label: JOB_WORDS.section.jobTasks },
  { key: "quotations", label: JOB_WORDS.section.quotations, requires: { action: "quotation", way: "read" } },
  { key: "approvals", label: JOB_WORDS.section.approvals, requires: { action: "approval", way: "read" } },
  { key: "payments", label: JOB_WORDS.section.payments, requires: { action: "payment-request", way: "read" } },
  { key: "invoices", label: JOB_WORDS.section.invoices, requires: { action: "invoice", way: "read" } },
  { key: "time", label: JOB_WORDS.section.time, requires: { action: "time-entry", way: "read" } },
];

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
      read<{ names: { taskTypes: Record<string, string> } }>("feed-read", { locale: screen.locale }).then(
        (feed) => feed.names.taskTypes,
        () => ({}),
      ),
    ),
    // Null while an item has no price (`item-unpriced`), or when the account can't read the totals.
    totals: quiet(jobId.then((id) => read<JobTotals>("job-total-read", { jobId: id })).catch(() => null)),
  };
}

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
  return (
    <PlatformSection
      id={id}
      title={say(label, locale)}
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
 * One job's page (`/<locale>/job/<jobId>`, showing its number): Summary (client, state, address, dates and priority, editable),
 * Items (each with its tasks as small chips and its price), Job Tasks (Add Task), Quotations (versions, Send,
 * Withdraw, and the lines in the `QuotationEditor`), Approvals and Change Orders, Payments (the client's requests and
 * payments), Invoices (the client's) and Time; the last five only for an account with their way. Each section reads
 * in its own `Suspense`, its real card meanwhile. History, Files, Referral, and Time and Profit aren't drawn: no
 * operation reads them yet.
 *
 * Reads `job-read`, `party-read`, `item-list`, `task-list`, `feed-read` (the
 * task types' names), `job-total-read`, `configuration-read`, `quotation-list`, `approval-list`, `approval-read`,
 * `change-order-read`, `payment-request-list`, `payment-list`, `invoice-list`, `time-entry-list`.
 *
 * @example
 * // src/app/[locale]/(platform)/job/[id]/page.tsx
 * return <JobPage screen={screen} jobId={id} currency="EUR" validityDays={30} />;
 */
export function JobPage({ screen, jobId: id, currency, validityDays }: JobPageProperties) {
  const { locale, perform, words } = screen;
  const read: JobRead = screen.read;
  const { job, jobId, client, tasks, taskTypes, totals } = readJobParts(screen, id);
  const items = quiet(jobId.then((id) => read<Page<Item>>("item-list", { jobId: id })).then((page) => page.items));
  const clientPartyId = quiet(job.then((value) => value.clientPartyId));
  const quotations = quiet(
    jobId.then((id) => read<Page<QuotationSummary>>("quotation-list", { jobId: id })).then((page) => page.items),
  );
  const itemTypes = quiet(
    read<{ itemTypes: { identifier: string }[] }>("configuration-read").then((configuration) =>
      configuration.itemTypes.map(({ identifier }) => ({
        identifier,
        name: configurationName(words, "item_type", identifier),
      })),
    ),
  );
  const approvals = quiet(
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
  );
  const requests = quiet(
    clientPartyId
      .then((payerPartyId) => read<Page<PaymentRequest>>("payment-request-list", { payerPartyId, limit: 100 }))
      .then((page) => page.items),
  );
  const payments = quiet(
    clientPartyId
      .then((payerPartyId) => read<Page<Payment>>("payment-list", { payerPartyId, limit: 100 }))
      .then((page) => page.items),
  );
  const invoices = quiet(
    clientPartyId.then((customerPartyId) => read<Page<InvoiceSummary>>("invoice-list", { customerPartyId })),
  );
  const time = quiet(
    jobId.then((id) => read<Page<TimeEntry>>("time-entry-list", { jobId: id })).then((page) => page.items),
  );
  const may = (action: string, way: "create" | "read" | "write" | "delete") => quiet(screen.may(action, way));
  return (
    <>
      <Section
        screen={screen}
        id="summary"
        fallback={<JobSummaryFallback locale={locale} />}
        unavailable={say(JOB_WORDS.summary.notFound, locale)}
      >
        <JobSummary
          locale={locale}
          perform={perform}
          job={job}
          client={client}
          mayPlan={may("priority", "write")}
          mayWrite={may("job", "write")}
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
      <Section screen={screen} id="job-tasks" fallback={<JobTaskListFallback locale={locale} />}>
        <JobTaskList
          locale={locale}
          perform={perform}
          jobId={jobId}
          tasks={tasks}
          taskTypes={taskTypes}
          mayCreate={may("task", "create")}
          mayWrite={may("task", "write")}
        />
      </Section>
      <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("quotation", "read")}>
        <Section screen={screen} id="quotations">
          <JobQuotationSection
            locale={locale}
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
          />
        </Section>
      </Gated>
      <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("invoice", "read")}>
        <Section screen={screen} id="invoices">
          <JobInvoiceSection locale={locale} perform={perform} clientPartyId={clientPartyId} invoices={invoices} />
        </Section>
      </Gated>
      <Gated loading={say(PLATFORM_WORDS.common.loading, locale)} allowed={may("time-entry", "read")}>
        <Section screen={screen} id="time">
          <JobTimeSection locale={locale} entries={time} tasks={tasks} taskTypes={taskTypes} />
        </Section>
      </Gated>
    </>
  );
}
