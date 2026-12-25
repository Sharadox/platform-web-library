import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { writeWorkEntries } from "@sharadox/platform-web-library/work-entry-write";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { WorkEntries, WorkEntrySource } from "@sharadox/platform-web-library/work-entry-write/type";

const LIMIT = 100;
/** The jobs whose approvals may be waiting for the client. */
const OPEN = new Set(["accepted", "booked", "in-progress", "delivered"]);

/**
 * A client's own work as cards' entries (To Do, Active Jobs, Past Jobs, Quotations: `writeWorkEntries`), read through
 * the registry's `own-work` operations, which narrow it to the account's Parties: `job-list`, `quotation-list`,
 * `payment-request-list`, `appointment-client-list` and, for each open job, `approval-list` of the sent ones. Your
 * Work's lists and the client's Home read it. On the server, in a promise the page hands its sections.
 *
 * @example
 * const entries = readWorkEntries(screen);
 * <WorkEntryList entries={entries.then((all) => all.toDo)} … />
 */
export function readWorkEntries(screen: PlatformScreen): Promise<WorkEntries> {
  const { locale } = screen;
  const jobs = screen.read<Page<JobSummary>>("job-list", { limit: LIMIT }).then((answer) => answer.items);
  const quotations = screen
    .read<Page<QuotationSummary>>("quotation-list", { limit: LIMIT })
    .then((answer) => answer.items);
  const requests = screen
    .read<Page<ShownPaymentRequest>>("payment-request-list", { limit: LIMIT })
    .then((answer) => answer.items);
  const approvals = jobs.then((list) =>
    Promise.all(
      list
        .filter((job) => OPEN.has(job.state))
        .map((job) =>
          screen.read<Page<ApprovalSummary>>("approval-list", { jobId: job.id, state: "sent" }).then(
            (answer) => answer.items,
            () => [],
          ),
        ),
    ).then((lists) => lists.flat()),
  );
  const appointments = screen
    .read<Page<NonNullable<WorkEntrySource["appointments"]>[number]>>("appointment-client-list", {})
    .then(
      (answer) => answer.items,
      () => [],
    );
  return handleRejection(
    Promise.all([jobs, quotations, requests, approvals, appointments]).then(
      ([jobList, quotationList, requestList, approvalList, appointmentList]) =>
        writeWorkEntries({
          locale,
          jobs: jobList,
          quotations: quotationList,
          requests: requestList,
          approvals: approvalList,
          appointments: appointmentList,
          ...(screen.numberingStyle ? { numberingStyle: screen.numberingStyle } : {}),
        }),
    ),
  );
}
