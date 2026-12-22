import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { Team } from "@sharadox/schedule-web-library/schedule/type";
import type { HourlyCost, StaffMember } from "@sharadox/work-web-library/staff-member/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A staff member with its hourly costs, the oldest first (`staff-read`). */
export interface StaffMemberWithCosts extends StaffMember {
  hourlyCosts: HourlyCost[];
}

/** A work type as `work-type-list` answers it: what staff make (upholstery, sewing…) and who has it. */
export interface WorkTypeSummary {
  id: string;
  identifier: string;
  taskTypes: string[];
  staffMemberIds: string[];
}

export interface StaffViewProperties {
  locale: PlatformLocale;
  /** The configuration's identifier words in the locale (`screen.words`), for the Roles and the teams. */
  words: IdentifierWords;
  /** The company's currency (`EUR`). */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`): a new hourly cost counts from it. */
  today: string;
  /** Every staff member with its hourly costs, on its way; null when the account may not read the staff. */
  staff: Promise<readonly StaffMemberWithCosts[] | null>;
  /** The teams (`team-list`), on their way. */
  teams: Promise<readonly Team[]>;
  /** The work types (`work-type-list`), on their way; none when the account may not read the configuration. */
  workTypes: Promise<readonly WorkTypeSummary[]>;
  /** Whether the account may link staff to Accounts (`staff-access:write`, the administrator's), on its way. */
  linkable: Promise<boolean>;
  /** Whether the account may change the staff (`staff:write`), on its way: without, read-only. */
  writable: Promise<boolean>;
  /** The site's server action (`staff-create`, `staff-hourly-cost-set`, `staff-work-type-set`, `staff-link`, `staff-unlink`, `team-*`). */
  perform: PlatformPerform;
}
