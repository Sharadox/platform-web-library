import type { Money } from "@sharadox/money-web-library/money/type";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { SubApplicationPreviewAccount } from "@sharadox/account-web-library/sub-application-set-up/type";
import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { Weekday } from "@sharadox/time-web-library/zoned-time/type";
import type { NumberFormat } from "@sharadox/work-web-library/work/type";
import type {
  ItemTypeConfiguration,
  JobTaskConfiguration,
  TaskTypeConfiguration,
  TaxRateConfiguration,
} from "@sharadox/work-web-library/work-configuration-write/type";
import type { PaymentScheduleStep } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { OnlinePaymentMethod, PayerKind } from "@sharadox/payment-web-library/payment/type";
import type { ReferralValue, ReferralWay } from "@sharadox/referral-web-library/referral/type";

/** A postal address, as party-web-library keeps it. */
export interface PlatformAddress {
  line1: string;
  line2?: string;
  postalCode: string;
  locality: string;
  /** ISO 3166-1 alpha-2, in capitals (`PT`). */
  countryCode: string;
}

/** A Role the company declares in the platform's Application: the ways of the platform's Actions it permits. */
export interface PlatformRole {
  identifier: string;
  actions: Readonly<Partial<Record<string, readonly Way[]>>>;
}

/** An item type, as the work keeps it, and the materials it usually needs (catalogue items by their SKU). */
export interface PlatformItemType extends ItemTypeConfiguration {
  materials?: { stockItem?: string; required: boolean }[];
}

/** A warehouse and its storage locations' codes (`A-01`). */
export interface PlatformWarehouse {
  identifier: string;
  address?: PlatformAddress;
  locations: string[];
}

/** What a company declares to run the platform; `preparePlatform` keeps the database in step with it. */
export interface PlatformConfiguration {
  /** The account system's Applications: the platform's own and the one people sign in on (its parent). */
  application: { identifier: string; parentIdentifier: string };
  company: {
    name: string;
    taxNumber: string;
    address: PlatformAddress;
    /** `Europe/Lisbon`: days, deadlines, years and quiet hours are read there. */
    timeZone: string;
    /** ISO 4217 (`EUR`). */
    currency: string;
    /** The languages of its pages and emails (`["pt", "en"]`); the first is a new client's. */
    locales: readonly string[];
    /** Whether prices are typed with tax (what the client pays) or without it. */
    pricesIncludeTax: boolean;
    /** The tax rate of an item type that names none (a `taxRates` identifier). */
    defaultTaxRate: string;
    /** Round tax per line (the default) or once per rate. */
    taxRounding?: "line" | "rate";
  };
  taxRates: TaxRateConfiguration[];
  /** The platform's Roles (account Roles of its Application); `index` is every account's. */
  roles: PlatformRole[];
  /** The Roles the Application's owner is given (`["administration"]`). */
  ownerRoles: string[];
  taskTypes: TaskTypeConfiguration[];
  itemTypes: PlatformItemType[];
  /** Job-level tasks: collection, delivery, installation, measuring. */
  jobTasks: JobTaskConfiguration[];
  warehouses: PlatformWarehouse[];
  /** What share of a job's total is asked when, and what its payment unblocks; the shares add up to 10,000. */
  paymentSchedule: PaymentScheduleStep[];
  /** The online methods offered for an amount and a payer (payment-web-library's `selectPaymentMethods`). */
  paymentMethods: (amount: Money, payer: PayerKind) => OnlinePaymentMethod[];
  quotation: {
    validityDays: number;
    /** Days after sending to follow up while unanswered. */
    followUpDays: number[];
    /** Days before its last valid day to say it expires soon. */
    expiringDaysBefore: number;
    numbering: { job: NumberFormat; quotation: NumberFormat };
  };
  feed: { deadlineWindowDays: number; showUpcomingDays: number };
  reminders: {
    paymentDays: number[];
    approvalDays: number[];
    appointmentHoursBefore: number;
    reviewDaysAfterDelivery: number;
    reviewAddress?: string;
    /** `["21:00", "09:00"]`: nothing is sent in between (company time). */
    quietHours: [string, string];
    /** Whole days nothing is sent. */
    quietWeekdays: Weekday[];
  };
  referral: {
    defaultWays: ReferralWay[];
    defaultDiscount: ReferralValue;
    defaultEarning: ReferralValue;
    /** The address's query parameter carrying a code (`referral`). */
    linkParameter: string;
    linkRememberDays: number;
    /** When a referred job's commission is earned. */
    earnedWhen: "paid-in-full" | "delivered";
    payout: ("cash" | "credit")[];
    withholdingBasisPoints: number;
    /** Whether a client asking for a code gets one at once (else staff get a lead). */
    selfService: boolean;
  };
  invoicing: {
    /** When documents are issued: for each payment received, when a request is sent, or by Finance. */
    issueOn: "payment" | "request" | "manual";
  };
  scheduling: { workdays: Weekday[]; hours: [string, string]; slotMinutes: number; slotsOffered: number };
  /** A new supplier order's number prefix (`PO-`). */
  supplierOrderNumberPrefix?: string;
  /** Test accounts for previews, with their platform Roles (made only off production). */
  previewAccounts?: SubApplicationPreviewAccount[];
  /** Every identifier above in each locale (`{ pt: { "platform.task_type.upholstery": "Estofo" } }`). */
  words: Readonly<Record<string, IdentifierWords>>;
}
