import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import { STATE_TONES, WORK_WORDS, writeDay, writeMoney } from "@sharadox/work-web-library/work-words";
import { fillText } from "@sharadox/platform-web-library/feed-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import type { JobState } from "@sharadox/work-web-library/job-state/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { WorkEntry } from "@sharadox/platform-web-library/work-entry-list/type";
import type { WorkEntries, WorkEntrySource } from "@sharadox/platform-web-library/work-entry-write/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

const ACTIVE: readonly JobState[] = ["accepted", "booked", "in-progress", "delivered"];
const PAST: readonly JobState[] = ["closed", "canceled"];
/** The requests still to pay, the most pressing first. */
const DUE = ["overdue", "partly-paid", "sent"] as const;

const words = WORK_AREA_WORDS.entry;

function jobEntry(job: JobSummary, locale: PlatformLocale): WorkEntry {
  return {
    key: `job-${job.id}`,
    title: fillText(words.job, locale, { number: job.number, title: job.title }),
    href: `/${locale}/work/${job.id}`,
    state: { text: say(WORK_WORDS.jobState[job.state], locale), tone: STATE_TONES.job[job.state] },
    details:
      job.finishEstimateOn && job.state !== "closed" && job.state !== "canceled"
        ? [fillText(words.jobEstimate, locale, { day: writeDay(job.finishEstimateOn, locale) })]
        : [],
  };
}

function requestEntry(request: ShownPaymentRequest, locale: PlatformLocale, style?: NumberingStyle): WorkEntry {
  const day = writeDay(request.dueDate, locale);
  const state =
    request.state === "overdue"
      ? { text: say(words.paymentLate, locale), tone: "danger" as const }
      : request.state === "partly-paid"
        ? { text: say(words.paymentPartly, locale), tone: "warning" as const }
        : { text: say(words.paymentToPay, locale), tone: "warning" as const };
  return {
    key: `payment-request-${request.id}`,
    title: writeDocumentNumber("payment-request", request.number, locale, style),
    href: `/${locale}/payment-request/${request.id}`,
    state,
    details: [fillText(request.state === "overdue" ? words.paymentOverdue : words.paymentDue, locale, { day })],
    ...(request.owed ? { amount: writeMoney(request.owed, locale) } : {}),
    action: say(words.pay, locale),
    primary: true,
  };
}

/**
 * Your Work's lists as cards, in the client's words: To Do (overdue payments, then quotations waiting for an answer,
 * approvals waiting, visits whose times were offered for the client to choose, and the other payments due), the active jobs (accepted, booked, in progress, delivered) and past
 * ones (closed, canceled), each opening its page, and every quotation with its state and total. A job still being
 * quoted shows only through its quotation. Amounts are the client's own, so they show whenever the registry gives
 * them.
 *
 * @example
 * const { toDo, active, past, quotations } = writeWorkEntries({ locale: "pt", jobs, quotations, requests, approvals });
 */
export function writeWorkEntries({
  locale,
  jobs,
  quotations,
  requests,
  approvals,
  appointments = [],
  numberingStyle,
}: WorkEntrySource): WorkEntries {
  const due = DUE.map((state) => requests.filter((request) => request.state === state));
  const toDo: WorkEntry[] = [
    ...due[0]!.map((request) => requestEntry(request, locale, numberingStyle)),
    ...quotations
      .filter((quotation) => quotation.state === "sent")
      .map((quotation) => ({
        key: `quotation-${quotation.id}`,
        title: writeDocumentNumber("quotation", quotation.number, locale, numberingStyle),
        href: `/${locale}/quotation/${quotation.id}`,
        state: { text: say(words.quotationWaiting, locale), tone: "warning" as const },
        details: [fillText(words.validUntil, locale, { day: writeDay(quotation.validUntil, locale) })],
        amount: writeMoney(quotation.total, locale),
        action: say(words.review, locale),
        primary: true,
      })),
    ...approvals.map((approval) => ({
      key: `approval-${approval.id}`,
      title: approval.title,
      href: `/${locale}/approval/${approval.id}`,
      state: { text: say(words.approvalWaiting, locale), tone: "warning" as const },
      action: say(words.review, locale),
      primary: true,
    })),
    ...appointments
      .filter(({ appointment }) => appointment.state === "tentative" && appointment.slots.length > 0)
      .map(({ appointment }) => ({
        key: `appointment-${appointment.id}`,
        title: say(words.visit, locale),
        href: `/${locale}/appointment/${appointment.id}`,
        state: { text: say(words.visitWaiting, locale), tone: "warning" as const },
        details: [fillText(words.visitSlots, locale, { count: String(appointment.slots.length) })],
        action: say(words.choose, locale),
        primary: true,
      })),
    ...due.slice(1).flatMap((list) => list.map((request) => requestEntry(request, locale, numberingStyle))),
  ];
  return {
    toDo,
    active: jobs.filter((job) => ACTIVE.includes(job.state)).map((job) => jobEntry(job, locale)),
    past: jobs.filter((job) => PAST.includes(job.state)).map((job) => jobEntry(job, locale)),
    quotations: quotations.map((quotation) => ({
      key: `quotation-${quotation.id}`,
      title: fillText(words.quotationVersion, locale, {
        document: writeDocumentNumber("quotation", quotation.number, locale, numberingStyle),
        version: String(quotation.version),
      }),
      href: `/${locale}/quotation/${quotation.id}`,
      state: {
        text: say(WORK_WORDS.quotationState[quotation.state], locale),
        tone: STATE_TONES.quotation[quotation.state],
      },
      details:
        quotation.state === "sent"
          ? [fillText(words.validUntil, locale, { day: writeDay(quotation.validUntil, locale) })]
          : [],
      amount: writeMoney(quotation.total, locale),
    })),
  };
}
