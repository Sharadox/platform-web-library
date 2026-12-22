"use client";
import { use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Select } from "@sharadox/interface-web-library/select";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { say as sayWork, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { ApprovalCard } from "@sharadox/platform-web-library/approval-card";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobApprovalSectionProperties } from "@sharadox/platform-web-library/job-approval-section/type";

/** The kinds staff add here (a change order's approval comes with its change order). */
const KINDS = ["material", "sample", "design"] as const;

/**
 * A job's approvals and change orders, one `ApprovalCard` each (a change order with its totals before and after):
 * Send to Client for a draft and Withdraw for a draft or sent one (`approval-send`, `approval-withdraw`), and Add
 * Approval (what the client approves, its kind and description: `approval-create`) for an account that may.
 *
 * @example
 * <JobApprovalSection locale="en" perform={perform} jobId={jobId} approvals={approvals} mayCreate={…} mayWrite={…} />
 */
export function JobApprovalSection({
  locale,
  perform,
  jobId,
  approvals,
  mayCreate,
  mayWrite,
}: JobApprovalSectionProperties) {
  const id = use(jobId);
  const entries = use(approvals);
  const create = use(mayCreate);
  const write = use(mayWrite);
  const run = useJobAction(locale);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<string>("material");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const act = async (approvalId: string, name: "approval-send" | "approval-withdraw") => {
    setPending(`${name}:${approvalId}`);
    await run(
      () => perform(name, { approvalId }),
      say(name === "approval-send" ? JOB_WORDS.approval.sent : JOB_WORDS.approval.withdrawn, locale),
    );
    setPending(null);
  };
  const add = async () => {
    if (!title.trim()) return setError(say(JOB_WORDS.approval.typeTitle, locale));
    setError(null);
    setPending("add");
    const done = await run(
      () =>
        perform("approval-create", {
          jobId: id,
          title: title.trim(),
          kind,
          ...(description.trim() ? { description: description.trim() } : {}),
        }),
      say(JOB_WORDS.approval.added, locale),
    );
    setPending(null);
    if (!done) return;
    setAdding(false);
    setTitle("");
    setDescription("");
  };
  return (
    <div className={styles.section}>
      <div className={styles.bar}>
        {!adding && (
          <Button look="secondary" icon="plus" disabled={!create} onClick={() => setAdding(true)}>
            {say(JOB_WORDS.approval.add, locale)}
          </Button>
        )}
      </div>
      {adding && (
        <Card title={say(JOB_WORDS.approval.add, locale)}>
          <div className={styles.form}>
            <TextField
              label={say(JOB_WORDS.approval.title, locale)}
              value={title}
              maxLength={200}
              onChange={(event) => setTitle(event.target.value)}
              error={error}
            />
            <Select
              label={say(JOB_WORDS.approval.kind, locale)}
              options={KINDS.map((value) => ({ value, label: sayWork(WORK_WORDS.approval.kind[value], locale) }))}
              value={kind}
              onChange={setKind}
            />
            <TextArea
              label={say(JOB_WORDS.approval.description, locale)}
              value={description}
              maxLength={10_000}
              onChange={(event) => setDescription(event.target.value)}
            />
            <div className={styles.buttons}>
              <Button look="secondary" onClick={() => setAdding(false)}>
                {say(JOB_WORDS.common.cancel, locale)}
              </Button>
              <Button
                look="primary"
                icon="plus"
                pending={pending === "add"}
                pendingLabel={say(JOB_WORDS.common.adding, locale)}
                onClick={() => void add()}
              >
                {say(JOB_WORDS.common.add, locale)}
              </Button>
            </div>
          </div>
        </Card>
      )}
      {entries.length === 0 ? (
        <EmptyState
          compact
          icon="document-check"
          title={say(JOB_WORDS.approval.none, locale)}
          description={say(JOB_WORDS.approval.noneText, locale)}
        />
      ) : (
        <ul className={styles.list}>
          {entries.map(({ approval, changeOrder }) => (
            <li key={approval.id}>
              <ApprovalCard
                locale={locale}
                approval={approval}
                changeOrder={changeOrder}
                actions={
                  write &&
                  (approval.state === "draft" || approval.state === "sent") && (
                    <div className={styles.buttons}>
                      {approval.state === "draft" && (
                        <Button
                          look="primary"
                          icon="email"
                          pending={pending === `approval-send:${approval.id}`}
                          onClick={() => void act(approval.id, "approval-send")}
                        >
                          {say(JOB_WORDS.approval.send, locale)}
                        </Button>
                      )}
                      <Button
                        look="secondary"
                        icon="close"
                        pending={pending === `approval-withdraw:${approval.id}`}
                        onClick={() => void act(approval.id, "approval-withdraw")}
                      >
                        {say(JOB_WORDS.approval.withdraw, locale)}
                      </Button>
                    </div>
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
