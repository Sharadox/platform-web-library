import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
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
import type { PdfFontFamily } from "@sharadox/pdf-web-library/pdf-font-register/type";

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

/** A work type and the task types it groups (their identifiers). */
export interface PlatformWorkType {
  identifier: string;
  taskTypes: string[];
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

/**
 * A vehicle of the company's fleet (schedule-web-library's, booked for collections, deliveries and installations),
 * known by its plate (`02-TU-81`), with the name staff see (`Ford Transit 340 L2 2.0 H2`).
 */
export interface PlatformVehicle {
  plate: string;
  name: string;
}

/**
 * A test account's staff member, made off production only (`seedPreviewStaff`), so previews show the team as it
 * works: the staff member takes the Name of the account whose Email this is and is linked to it.
 */
export interface PlatformPreviewStaffMember {
  /** The account's Email: one of `previewAccounts`, or the owner's test account. */
  email: string;
  /** What the person makes (`workTypes` identifiers); none sees everything their Roles may do. */
  workTypes: string[];
  /** What an hour of their work costs the company (for the profit reports), from the day it is made. */
  hourlyCost?: Money;
}

/**
 * A company's look on its documents and emails: its logo, its fonts and the colors of the documents' bars and stripes.
 * Nothing in the platform names a company: a client library brings its own (Luis Pires Decor's black bars on light
 * gray stripes, set in Geist).
 */
export interface PlatformBranding {
  /**
   * The logo as PNG files: `light` the real logo in black (with a thin white outline for mail apps that darken
   * emails), `dark` the same in white for dark themes; `width` and `height` the size it is shown at, in points on
   * documents and pixels in emails.
   */
  logo?: { light: Uint8Array; dark?: Uint8Array; width: number; height: number };
  /** The documents' fonts (TTF or WOFF files on the server), registered once; Helvetica without them. */
  fonts?: readonly PdfFontFamily[];
  /** The family the documents are set in (one of `fonts`). */
  fontFamily?: string;
  /** The title bars' and table headers' color (`#000000` unless told). */
  barColor?: string;
  /** The alternate rows' color (`#F2F2F2` unless told). */
  stripeColor?: string;
  /** Whether emails write the company's name beside the logo. */
  wordmark?: boolean;
}

/**
 * The terms every quotation carries, in each of the company's languages: a sentence per term. A version never
 * changes: a new text is a new `version` (kebab-case, `2027-01`), recorded per language with its PDF's SHA-256
 * (work-web-library's `terms_version`), which each acceptance proves.
 */
export interface PlatformTerms {
  version: string;
  /**
   * Whether these are stand-in terms, not yet the lawyer's: written into the configuration so nobody takes them for
   * the reviewed text (the documents still show them as they are).
   */
  placeholder: boolean;
  /** Each locale's terms, one sentence each (`{ en: ["The quotation is valid…"], pt: […] }`). */
  texts: Readonly<Record<string, readonly string[]>>;
}

/**
 * What the company's documents and emails say of it beyond `company`: the legal name and the registry details a
 * company's documents must carry (Código das Sociedades Comerciais, art. 171), how to reach it, where transfers go,
 * its look and its terms.
 */
export interface PlatformDocuments {
  /** The registered name (`Example Workshop, Lda.`): on every document, beside the trade name. */
  legalName: string;
  /** The registered office, when it isn't `company.address`. */
  registeredOffice?: PlatformAddress;
  /** The commercial registry and the share capital, as the documents write them. */
  registry?: string;
  shareCapital?: string;
  website: string;
  /** Where replies to the emails go, and the documents' contact (`contact@example.com`). */
  email: string;
  telephone?: string;
  /** The account transfers go to (on payment requests and quotations), and its bank's name. */
  iban?: string;
  bank?: string;
  branding: PlatformBranding;
  /** The terms new quotations carry. */
  terms: PlatformTerms;
  /** Earlier versions still carried by quotations sent before (their PDFs are rendered once, but a draft may wait). */
  previousTerms?: readonly PlatformTerms[];
}

/** What a company declares to run the platform; `preparePlatform` keeps the database in step with it. */
/** A time the company is closed: its first and last day (`yyyy-mm-dd`, inclusive). */
export interface PlatformClosure {
  from: string;
  to: string;
}

export interface PlatformConfiguration {
  /**
   * The account system's Applications: the platform's own and the one people sign in on (its parent), and the start
   * of its Index and Ban Roles' identifiers (`platform` → `platform-index`, `platform-ban`), as a Role's identifier is
   * unique across every Application.
   */
  application: {
    identifier: string;
    parentIdentifier: string;
    rolePrefix: string;
    /**
     * Not open to everyone yet (account-web-library's Closed Applications): only the Application's owner and, off
     * production, its preview accounts get in, and those the owner gives the Role `<rolePrefix>-entry`. False when left
     * out; preparing again keeps whatever is declared, so a deploy never opens a closed Application.
     */
    closed?: boolean;
  };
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
  /**
   * The platform's Roles (account Roles of its Application; identifiers unique across every Application);
   * `<rolePrefix>-index` is every account's.
   */
  roles: PlatformRole[];
  /**
   * What staff make (`upholstery`, `sewing`), each grouping task types: staff members have work types, and the feed
   * is filtered by them (by default the person's own). Left out: none.
   */
  workTypes?: PlatformWorkType[];
  /** The Roles the Application's owner is given (`["administration"]`). */
  ownerRoles: string[];
  taskTypes: TaskTypeConfiguration[];
  itemTypes: PlatformItemType[];
  /** Job-level tasks: collection, delivery, installation, measuring. */
  jobTasks: JobTaskConfiguration[];
  warehouses: PlatformWarehouse[];
  /** The fleet: each vehicle by its plate. Left out: none (staff may still add vehicles in the Schedule area). */
  vehicles?: PlatformVehicle[];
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
    /**
     * How documents are numbered: jobs and quotations (work-web-library's `NumberFormat`), payment requests
     * (`paymentRequest`, counted by the work's yearly counters; payment-web-library's own `<year>-<0001…>` when left
     * out), and how a number is written before people (`style`: the document's full name in their language, `name`,
     * "Orçamento 2027/1", the default; or its code, `code`, "OR 2027/1", should a rule ever require codes).
     */
    numbering: {
      job: NumberFormat;
      quotation: NumberFormat;
      paymentRequest?: NumberFormat;
      style?: NumberingStyle;
    };
    /**
     * Where the company's own count stood before the platform, for a running count (`yearly: false`) to carry on
     * from (`{ quotation: 53 }`: the next quotation is 54). Written once, before the count starts; never moves it.
     */
    continueFrom?: { job?: number; quotation?: number };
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
  scheduling: {
    workdays: Weekday[];
    hours: [string, string];
    slotMinutes: number;
    slotsOffered: number;
    /**
     * The days the company is closed (holidays), each from its first to its last day (`yyyy-mm-dd`, inclusive, in the
     * company's time zone): the slots suggested start on the first open day after one.
     */
    closures?: PlatformClosure[];
  };
  /** A new supplier order's number prefix (`PO-`). */
  supplierOrderNumberPrefix?: string;
  /** Test accounts for previews, with their platform Roles (made only off production). */
  previewAccounts?: SubApplicationPreviewAccount[];
  /** Those test accounts as staff members, with their work types and hourly costs (made only off production). */
  previewStaff?: PlatformPreviewStaffMember[];
  /** The company's details, look and terms on its documents and emails. */
  documents: PlatformDocuments;
  /** Every identifier above in each locale (`{ pt: { "platform.task_type.upholstery": "Estofo" } }`). */
  words: Readonly<Record<string, IdentifierWords>>;
}
