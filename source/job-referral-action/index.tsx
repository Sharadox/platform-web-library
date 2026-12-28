"use client";
import { use, useState } from "react";
import { SectionAction } from "@sharadox/interface-web-library/section";
import { Button } from "@sharadox/interface-web-library/button";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobReferralActionProperties } from "@sharadox/platform-web-library/job-referral-action/type";

/** The states a job's referral code may still change in. */
const BEFORE_ACCEPTANCE: readonly string[] = ["draft", "quoted"];

/**
 * Staff's way to apply a referral code to a job before it is accepted: Set Code (the code the client gave, typed:
 * `job-referral-set` as a `coupon`, its discount added and an open quotation sent again as a new version), or Remove
 * Code once one is there (`job-referral-delete`); each with its notification (the refusal in words) and the page read
 * again. Nothing for an account that may not, nor once the job is accepted.
 *
 * @example
 * <JobReferralAction locale="en" perform={perform} job={job} hasCode={hasCode} mayWrite={may("referral", "write")} />
 */
export function JobReferralAction({ locale, perform, job, hasCode, mayWrite }: JobReferralActionProperties) {
  const { id, state } = use(job);
  const has = use(hasCode);
  const write = use(mayWrite);
  const run = useJobAction(locale);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  if (!write || !BEFORE_ACCEPTANCE.includes(state)) return null;
  const words = JOB_WORDS.referral;
  if (has)
    return (
      <div className={styles.action}>
        <Button
          look="secondary"
          icon="close"
          pending={pending}
          onClick={async () => {
            setPending(true);
            await run(() => perform("job-referral-delete", { jobId: id }), say(words.removed, locale));
            setPending(false);
          }}
        >
          {say(words.remove, locale)}
        </Button>
      </div>
    );
  if (!open)
    return (
      <SectionAction>
        <Button look="secondary" icon="plus" onClick={() => setOpen(true)}>
          {say(words.set, locale)}
        </Button>
      </SectionAction>
    );
  const apply = async () => {
    const typed = code.trim().toUpperCase();
    if (!typed) return;
    setPending(true);
    const done = await run(
      () => perform("job-referral-set", { jobId: id, code: typed, arrival: "coupon" }),
      say(words.applied, locale),
    );
    setPending(false);
    if (!done) return;
    setOpen(false);
    setCode("");
  };
  return (
    <div className={styles.action}>
      <div className={styles.field}>
        <TextField
          label={say(words.code, locale)}
          value={code}
          maxLength={40}
          onChange={(event) => setCode(event.target.value)}
        />
      </div>
      <Button look="secondary" onClick={() => setOpen(false)} disabled={pending}>
        {say(JOB_WORDS.common.cancel, locale)}
      </Button>
      <Button look="primary" pending={pending} onClick={() => void apply()}>
        {say(words.apply, locale)}
      </Button>
    </div>
  );
}
