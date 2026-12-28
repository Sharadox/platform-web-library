import type { Kysely } from "kysely";
import { nextNumber } from "@sharadox/work-web-library/number-next";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { readCustomer } from "@sharadox/platform-web-library/customer-read";
import { readPayer } from "@sharadox/platform-web-library/payer-read";
import { countReferralUses } from "@sharadox/platform-web-library/referral-use-count";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformOptions, PlatformOptionsInput } from "@sharadox/platform-web-library/platform-options/type";

/** The area of the platform's files in the bucket (`<branch>/platform/…`). */
export const PLATFORM_FILE_AREA = "platform";

/** Drops the keys whose values are absent, so options never carry an `undefined` the libraries would read as set. */
const present = <Value extends object>(value: Value) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Value;

/**
 * Every library's options from one `PlatformServer` and its configuration: the work's money, clock and numbering, the
 * feed's windows and workdays, the stock's labels, the payments' provider, methods and payers, the invoices' provider
 * and customers, the referrals' terms and use count, the scheduling's working hours, the reminders' quiet time and the
 * files' place. The flow's hooks (`PlatformHooks`) plug into the libraries' events.
 *
 * @example
 * const options = createPlatformOptions(server, { hooks: createPlatformHooks(server), roleIds });
 * await createJob(server.database, input, options.work);
 */
export function createPlatformOptions(server: PlatformServer, input: PlatformOptionsInput = {}): PlatformOptions {
  const { configuration, now } = server;
  const { company } = configuration;
  const hooks = input.hooks ?? {};
  const clock = present({ now });
  const work = present({
    currency: company.currency,
    pricesIncludeTax: company.pricesIncludeTax,
    timeZone: company.timeZone,
    taxRounding: company.taxRounding,
    numbering: { job: configuration.quotation.numbering.job, quotation: configuration.quotation.numbering.quotation },
    now,
  });
  const paymentRequestNumbering = configuration.quotation.numbering.paymentRequest;
  return {
    work,
    workOperations: present({
      ...work,
      roleIds: input.roleIds,
      workdays: configuration.scheduling.workdays,
      hours: configuration.scheduling.hours,
      deadlineWindowDays: configuration.feed.deadlineWindowDays,
      showUpcomingDays: configuration.feed.showUpcomingDays,
      readWorkers: hooks.readWorkers ?? (async () => []),
      readOutsideBlockers: hooks.readOutsideBlockers,
      readOutsideDates: hooks.readOutsideDates,
      onAccepted: hooks.onAccepted,
      onApplied: hooks.onApplied,
    }),
    stock: present({
      currency: company.currency,
      ...clock,
      supplierOrderNumberPrefix: configuration.supplierOrderNumberPrefix,
      labelAddress: (labelCode: string) => `${server.siteAddress}/s/${labelCode}`,
      onEvent: hooks.onStockEvent,
    }),
    payment: present({
      currency: company.currency,
      timeZone: company.timeZone,
      ...clock,
      provider: server.paymentProvider,
      branch: server.files.branch,
      methods: configuration.paymentMethods,
      readPayer,
      createNumber:
        paymentRequestNumbering &&
        ((transaction: Kysely<PaymentDatabase>, moment: Date) =>
          nextNumber(transaction as unknown as Kysely<WorkDatabase>, "payment-request", paymentRequestNumbering, {
            timeZone: company.timeZone,
            now: moment,
          })),
      onEvent: hooks.onPaymentEvent,
    }),
    invoice: present({
      configuration: {
        currency: company.currency,
        pricesIncludeTax: company.pricesIncludeTax,
        timeZone: company.timeZone,
      },
      provider: server.invoicingProvider,
      readCustomer: (partyId: string) => readCustomer(server.database, partyId),
      files: { ...server.files, area: PLATFORM_FILE_AREA },
      deliver: server.deliverInvoice,
      onEvent: hooks.onInvoiceEvent,
      ...clock,
    }),
    referral: present({
      currency: company.currency,
      timeZone: company.timeZone,
      ...clock,
      defaults: {
        ways: configuration.referral.defaultWays,
        discount: configuration.referral.defaultDiscount,
        earning: configuration.referral.defaultEarning,
      },
      payoutKinds: configuration.referral.payout,
      withholdingBasisPoints: configuration.referral.withholdingBasisPoints,
      countUses: countReferralUses,
      onEvent: hooks.onReferralEvent,
    }),
    schedule: present({
      configuration: { timeZone: company.timeZone, ...configuration.scheduling },
      ...clock,
      onEvent: hooks.onScheduleEvent,
    }),
    quietTime: {
      timeZone: company.timeZone,
      quietHours: configuration.reminders.quietHours,
      quietWeekdays: configuration.reminders.quietWeekdays,
    },
    file: { database: server.database, ...server.files, area: PLATFORM_FILE_AREA },
  };
}
