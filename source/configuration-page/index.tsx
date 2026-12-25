import { Card } from "@sharadox/interface-web-library/card";
import { zonedParts } from "@sharadox/time-web-library/zoned-time";
import { CONFIGURATION_SECTIONS, CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { ItemTypeView } from "@sharadox/platform-web-library/item-type-view";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { StaffView } from "@sharadox/platform-web-library/staff-view";
import { TaskTemplateView } from "@sharadox/platform-web-library/task-template-view";
import { TaskTypeView } from "@sharadox/platform-web-library/task-type-view";
import { TaxRateView } from "@sharadox/platform-web-library/tax-rate-view";
import { AllowedContent } from "@sharadox/platform-web-library/allowed-content";
import { scheduleResources } from "@sharadox/platform-web-library/schedule-resource";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { TeamView } from "@sharadox/platform-web-library/team-view";
import { WarehouseView } from "@sharadox/platform-web-library/warehouse-view";
import styles from "./index.module.scss";
import type { ReactNode } from "react";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { Team } from "@sharadox/schedule-web-library/schedule/type";
import type { Warehouse } from "@sharadox/stock-web-library/stock/type";
import type { StaffMember } from "@sharadox/work-web-library/staff-member/type";
import type { WorkConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";
import type { ConfigurationPageProperties } from "@sharadox/platform-web-library/configuration-page/type";
import type { StaffMemberWithCosts, WorkTypeSummary } from "@sharadox/platform-web-library/staff-view/type";

/**
 * The Configuration area's page body (`/<locale>/configuration`): Item Types and Base Prices, Task Types and Roles,
 * Task Templates (a dependency editor per item type), Payment Schedule, Warehouses, Tax Rates, Terms Versions and
 * Staff (`CONFIGURATION_SECTIONS`). The work's configuration is read once (`configuration-read`) for its four
 * sections and changed through `configuration-update`; warehouses through the stock's operations; the staff, their
 * hourly costs, work types (`work-type-list`, `staff-work-type-set`) and the teams through the work's, the
 * platform's and the schedule's; linking staff to Accounts (`staff-link`, `staff-unlink`) only with
 * `staff-access:write` (the administrator's). Every change the configuration in code also
 * declares is marked edited, so `preparePlatform` keeps it. The payment schedule and the terms versions have no
 * operations yet: they say where they are set. What the account may not read is never read.
 *
 * @example
 * // src/app/[locale]/(platform)/configuration/page.tsx
 * <ConfigurationPage screen={screen} currency="EUR" timeZone="Europe/Lisbon" />
 */
export function ConfigurationPage({ screen, currency, timeZone, now = new Date() }: ConfigurationPageProperties) {
  const { locale, perform, words } = screen;
  const gated = <Result,>(action: string, read: () => Promise<Result>, otherwise: Result) =>
    screen.may(action, "read").then((may) => (may ? read() : otherwise));
  const configuration = gated(
    "configuration",
    () => screen.read<WorkConfiguration>("configuration-read"),
    null as WorkConfiguration | null,
  );
  const writable = screen.may("configuration", "write");
  const stock = screen.may("stock", "read");
  const warehouses = stock.then((may) =>
    may ? screen.read<Page<Warehouse>>("warehouse-list").then(({ items }) => items) : [],
  );
  const staff = gated(
    "staff",
    async () => {
      const { items } = await screen.read<Page<StaffMember>>("staff-list");
      return Promise.all(
        items.map((member) => screen.read<StaffMemberWithCosts>("staff-read", { staffMemberId: member.id })),
      );
    },
    null as StaffMemberWithCosts[] | null,
  );
  const workTypes = gated(
    "configuration",
    () => screen.read<Page<WorkTypeSummary>>("work-type-list").then(({ items }) => items),
    [] as WorkTypeSummary[],
  );
  const teams = gated("staff", () => screen.read<Page<Team>>("team-list").then(({ items }) => items), [] as Team[]);
  const work = { locale, words, configuration, writable, perform };
  const notice = (text: string) => (
    <Card>
      <p className={styles.notice}>{text}</p>
    </Card>
  );
  const resources = Promise.all([teams, staff]).then(([teamList, members]) =>
    scheduleResources({ words, teams: teamList, staff: members ?? [], vehicles: [] }),
  );
  const contents: Record<string, ReactNode> = {
    "item-types": <ItemTypeView {...work} currency={currency} />,
    "task-types": <TaskTypeView {...work} />,
    "task-templates": <TaskTemplateView {...work} />,
    "payment-schedule": notice(say(CONFIGURATION_WORDS.notice.paymentSchedule, locale)),
    warehouses: (
      <AllowedContent allowed={stock} notice={say(PLATFORM_WORDS.common.unreadable, locale)}>
        <WarehouseView
          locale={locale}
          words={words}
          warehouses={warehouses}
          mayDelete={screen.may("stock", "delete")}
          perform={perform}
        />
      </AllowedContent>
    ),
    "tax-rates": <TaxRateView {...work} />,
    "terms-versions": notice(say(CONFIGURATION_WORDS.notice.termsVersions, locale)),
    staff: (
      <>
        <StaffView
          locale={locale}
          words={words}
          currency={currency}
          today={zonedParts(now, timeZone).date}
          staff={staff}
          workTypes={workTypes}
          writable={screen.may("staff", "write")}
          linkable={screen.may("staff-access", "write")}
          perform={perform}
        />
        <MayShow allowed={screen.may("staff", "read")} loading={say(PLATFORM_WORDS.common.loading, locale)}>
          <TeamView locale={locale} words={words} teams={teams} resources={resources} perform={perform} />
        </MayShow>
      </>
    ),
  };
  return CONFIGURATION_SECTIONS.map((section) => (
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
  ));
}
