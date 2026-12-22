"use client";
import { Suspense, use } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { MoneyField } from "@sharadox/money-web-library/money-field";
import { TeamSection } from "@sharadox/schedule-web-library/team-section";
import { localeTag, writeDay, writeMoney } from "@sharadox/work-web-library/work-words";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { StaffMemberWithCosts, StaffViewProperties } from "@sharadox/platform-web-library/staff-view/type";

/** The hourly cost in effect today: the last one from today or before. */
const currentCost = (member: StaffMemberWithCosts, today: string) =>
  member.hourlyCosts.filter((cost) => cost.effectiveFrom <= today).at(-1);

/** The staff, once they are there. */
function StaffCards({ locale, words, currency, today, staff, teams, writable, perform }: StaffViewProperties) {
  const router = useRouter();
  const members = use(staff);
  const may = use(writable);
  if (members === null)
    return (
      <p role="note" className={styles.notice}>
        {say(PLATFORM_WORDS.common.unreadable, locale)}
      </p>
    );
  const saved = async (name: string, input: unknown) => {
    const error = await saveConfiguration(perform, locale, name, input);
    if (error === null) router.refresh();
    return error;
  };
  const change = async (name: string, input: unknown) => {
    const answer = await toScreenAnswer(perform(name, input));
    if (answer === null) router.refresh();
    return answer;
  };
  const costText = (member: StaffMemberWithCosts) => {
    const cost = currentCost(member, today);
    if (!cost) return say(CONFIGURATION_WORDS.field.noHourlyCost, locale);
    return `${writeMoney(cost.amount, locale)} · ${say(CONFIGURATION_WORDS.field.effectiveFrom, locale)} ${writeDay(cost.effectiveFrom, locale)}`;
  };
  return (
    <div className={styles.fields}>
      <Card>
        <p className={styles.notice}>{say(CONFIGURATION_WORDS.notice.roles, locale)}</p>
      </Card>
      {may && (
        <Card>
          <EditablePanel
            words={panelWords(locale)}
            label={say(CONFIGURATION_WORDS.action.addStaff, locale)}
            view={say(CONFIGURATION_WORDS.notice.addStaff, locale)}
            editLabel={say(CONFIGURATION_WORDS.action.addStaff, locale)}
            fields={
              <TextField name="name" label={say(CONFIGURATION_WORDS.field.name, locale)} autoComplete="off" required />
            }
            onSave={(form) => saved("staff-create", { name: String(form.get("name")).trim() })}
          />
        </Card>
      )}
      {members.length === 0 ? (
        <EmptyState compact title={say(CONFIGURATION_WORDS.notice.noStaff, locale)} />
      ) : (
        <ul className={styles.list}>
          {members.map((member) => (
            <li key={member.id} className={styles.item}>
              <Card
                title={member.name}
                description={
                  <StatusBadge tone={member.accountId ? "success" : "neutral"}>
                    {say(CONFIGURATION_WORDS.field[member.accountId ? "linked" : "unlinked"], locale)}
                  </StatusBadge>
                }
              >
                <EditablePanel
                  words={panelWords(locale)}
                  label={say(CONFIGURATION_WORDS.field.hourlyCost, locale)}
                  view={costText(member)}
                  editLabel={say(CONFIGURATION_WORDS.action.setHourlyCost, locale)}
                  {...(may ? {} : { editButton: () => null })}
                  fields={
                    <MoneyField
                      name="amount"
                      label={say(CONFIGURATION_WORDS.field.hourlyCost, locale)}
                      currency={currency}
                      locale={localeTag(locale)}
                      invalidError={say(PLATFORM_WORDS.refusal.input, locale)}
                      required
                      {...(currentCost(member, today) ? { defaultValue: currentCost(member, today)!.amount } : {})}
                    />
                  }
                  onSave={(form) =>
                    saved("staff-hourly-cost-set", {
                      staffMemberId: member.id,
                      amount: Number(form.get("amount")),
                      effectiveFrom: today,
                    })
                  }
                />
              </Card>
            </li>
          ))}
        </ul>
      )}
      <TeamSection
        locale={locale}
        teams={teams}
        people={members.flatMap((member) => (member.accountId ? [{ id: member.accountId, label: member.name }] : []))}
        teamLabel={(identifier) => configurationWord(words, "team", identifier)}
        onCreate={(team) => change("team-create", team)}
        onUpdate={(team) => change("team-update", team)}
        onDelete={(teamId) => change("team-delete", { teamId })}
      />
    </div>
  );
}

/**
 * The Configuration area's Staff: who has which Role is the account system's (said here), Add Staff Member
 * (`staff-create`), one card per staff member (linked to an Account or not) with the hourly cost in effect today
 * read-only, Set Hourly Cost from today (`staff-hourly-cost-set`), and the teams (schedule-web-library's
 * `TeamSection`, its members ticked from the linked staff). Changing the staff needs a fresh Authentication: a
 * refusal asks to confirm it's you.
 *
 * @example
 * <StaffView locale="en" words={screen.words} currency="EUR" today="2027-01-05" staff={staff} teams={teams} writable={writable} perform={perform} />
 */
export function StaffView(properties: StaffViewProperties) {
  return (
    <Suspense fallback={<Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, properties.locale)} />}>
      <StaffCards {...properties} />
    </Suspense>
  );
}
