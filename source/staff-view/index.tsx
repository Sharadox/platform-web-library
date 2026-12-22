"use client";
import { Suspense, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { MoneyField } from "@sharadox/money-web-library/money-field";
import { TeamSection } from "@sharadox/schedule-web-library/team-section";
import { localeTag, writeDay, writeMoney } from "@sharadox/work-web-library/work-words";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { StaffMemberWithCosts, StaffViewProperties } from "@sharadox/platform-web-library/staff-view/type";

/** The hourly cost in effect today: the last one from today or before. */
const currentCost = (member: StaffMemberWithCosts, today: string) =>
  member.hourlyCosts.filter((cost) => cost.effectiveFrom <= today).at(-1);

/** An Account's ID, as Account Settings shows it. */
const ACCOUNT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The staff, once they are there. */
function StaffCards({
  locale,
  words,
  currency,
  today,
  staff,
  teams,
  workTypes,
  writable,
  linkable,
  perform,
}: StaffViewProperties) {
  const router = useRouter();
  const members = use(staff);
  const may = use(writable);
  const types = use(workTypes);
  const mayLink = use(linkable);
  const run = useScreenAction(
    useMemo(
      () => ({
        done: PLATFORM_WORDS.common.done[locale],
        failed: PLATFORM_WORDS.common.failed[locale],
        explain: (refusal: { reason: string }) => explainPlatformRefusal(refusal, locale),
      }),
      [locale],
    ),
  );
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
  const typeName = (identifier: string) => configurationWord(words, "work_type", identifier);
  const typesOf = (memberId: string) => types.filter((type) => type.staffMemberIds.includes(memberId));
  const unlink = async (memberId: string) => {
    if (await run(() => toScreenAnswer(perform("staff-unlink", { staffMemberId: memberId })))) router.refresh();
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
                  <span className={styles.account}>
                    <StatusBadge tone={member.accountId ? "success" : "neutral"}>
                      {say(CONFIGURATION_WORDS.field[member.accountId ? "linked" : "unlinked"], locale)}
                    </StatusBadge>
                    {mayLink && member.accountId && (
                      <Button look="plain" onClick={() => void unlink(member.id)}>
                        {say(CONFIGURATION_WORDS.action.unlink, locale)}
                      </Button>
                    )}
                  </span>
                }
              >
                {mayLink && !member.accountId && (
                  <EditablePanel
                    words={panelWords(locale)}
                    label={say(CONFIGURATION_WORDS.field.account, locale)}
                    view={say(CONFIGURATION_WORDS.notice.linkAccount, locale)}
                    editLabel={say(CONFIGURATION_WORDS.action.linkAccount, locale)}
                    fields={
                      <TextField
                        name="accountId"
                        label={say(CONFIGURATION_WORDS.field.accountId, locale)}
                        hint={say(CONFIGURATION_WORDS.field.accountIdHint, locale)}
                        autoComplete="off"
                        required
                      />
                    }
                    onSave={async (form) => {
                      const accountId = String(form.get("accountId")).trim();
                      if (!ACCOUNT_ID.test(accountId)) return say(CONFIGURATION_WORDS.notice.accountIdInvalid, locale);
                      return saved("staff-link", { staffMemberId: member.id, accountId });
                    }}
                  />
                )}
                <EditablePanel
                  words={panelWords(locale)}
                  label={say(CONFIGURATION_WORDS.field.workTypes, locale)}
                  view={
                    typesOf(member.id)
                      .map((type) => typeName(type.identifier))
                      .join(", ") || say(CONFIGURATION_WORDS.field.noWorkTypes, locale)
                  }
                  editLabel={say(CONFIGURATION_WORDS.action.setWorkTypes, locale)}
                  {...(may && types.length > 0 ? {} : { editButton: () => null })}
                  fields={
                    <fieldset className={styles.roles}>
                      <legend className={styles.legend}>{say(CONFIGURATION_WORDS.field.workTypes, locale)}</legend>
                      {types.map((type) => (
                        <Checkbox
                          key={type.id}
                          name="workType"
                          value={type.identifier}
                          label={typeName(type.identifier)}
                          defaultChecked={type.staffMemberIds.includes(member.id)}
                        />
                      ))}
                    </fieldset>
                  }
                  onSave={(form) =>
                    saved("staff-work-type-set", {
                      staffMemberId: member.id,
                      workTypes: form.getAll("workType").map(String),
                    })
                  }
                />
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
