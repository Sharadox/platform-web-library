"use client";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, use } from "react";
import { Select } from "@sharadox/interface-web-library/select";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import { JOB_LIST_STAGES } from "@sharadox/platform-web-library/job-stage";
import type { JobListStageSelectProperties } from "@sharadox/platform-web-library/job-list-stage/type";

/** The select once the stages are known: choosing one puts it in the address, without a full reload. */
function Chosen({ locale, value, stages }: JobListStageSelectProperties) {
  const router = useRouter();
  const path = usePathname();
  const known = use(stages);
  return (
    <Select
      className={styles.select}
      label={say(JOB_WORDS.stage.stage, locale)}
      value={value}
      options={known.map((stage) => ({ value: stage.key, label: say(stage.label, locale) }))}
      onChange={(key) => router.replace(key === "open" ? path : `${path}?stage=${key}`, { scroll: false })}
    />
  );
}

/**
 * The job list's stage select (Open Jobs, Drafts, Quoted, Accepted and Booked, In Progress, Delivered, Closed,
 * Canceled): the chosen stage goes in the address (`?stage=quoted`; none for the open jobs), so the page shows that
 * stage's table and a link or a reload keeps it. Disabled until the stages the account may read are known.
 *
 * @example
 * <JobListStageSelect locale="en" value="open" stages={stages} />
 */
export function JobListStageSelect(properties: JobListStageSelectProperties) {
  const { locale, value } = properties;
  // The stage shown, alone, while the others are on their way.
  const shown = JOB_LIST_STAGES.filter((stage) => stage.key === value);
  return (
    <Suspense
      fallback={
        <Select
          className={styles.select}
          label={say(JOB_WORDS.stage.stage, locale)}
          value={value}
          options={shown.map((stage) => ({ value: stage.key, label: say(stage.label, locale) }))}
          disabled
        />
      }
    >
      <Chosen {...properties} />
    </Suspense>
  );
}
