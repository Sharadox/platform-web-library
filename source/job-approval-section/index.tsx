"use client";
import { use, useState } from "react";
import { SectionAction } from "@sharadox/interface-web-library/section";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { PendingMark } from "@sharadox/interface-web-library/pending-mark";
import { Select } from "@sharadox/interface-web-library/select";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { say as sayWork, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { ApprovalCard } from "@sharadox/platform-web-library/approval-card";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ApprovalKind } from "@sharadox/work-web-library/approval/type";
import type { JobApprovalSectionProperties } from "@sharadox/platform-web-library/job-approval-section/type";

/** The kinds staff add here (a change order's approval comes with its change order). */
const KINDS = ["material", "sample", "design"] as const;

/**
 * A job's approvals and change orders, one `ApprovalCard` each (a change order with its totals before and after):
 * Send to Client for a draft and Withdraw for a draft or sent one (`approval-send`, `approval-withdraw`), and Add
 * Approval (what the client approves, its kind and description: `approval-create`) for an account that may: the new
 * one shows at once, marked as adding, until the page's list has it, and goes back to the form when refused.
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
  // The approval being added, shown at once until the page's list has it (or taken back when refused).
  const [added, setAdded] = useState<{ title: string; kind: string; description: string; count: number } | null>(null);
  const add = async () => {
    if (!title.trim()) return setError(say(JOB_WORDS.approval.typeTitle, locale));
    setError(null);
    const shown = { title: title.trim(), kind, description: description.trim(), count: entries.length };
    setAdded(shown);
    setAdding(false);
    const done = await run(
      () =>
        perform("approval-create", {
          jobId: id,
          title: shown.title,
          kind,
          ...(shown.description ? { description: shown.description } : {}),
        }),
      say(JOB_WORDS.approval.added, locale),
    );
    if (!done) {
      setAdded(null);
      setAdding(true);
      return;
    }
    setTitle("");
    setDescription("");
  };
  const waiting = added !== null && entries.length === added.count ? added : null;
  return (
    <div className={styles.section}>
      <SectionAction>
        {!adding && (
          <Button look="secondary" icon="plus" disabled={!create} onClick={() => setAdding(true)}>
            {say(JOB_WORDS.approval.add, locale)}
          </Button>
        )}
      </SectionAction>
      {adding && (
        <Card title={say(JOB_WORDS.approval.add, locale)} description={say(JOB_WORDS.approval.addText, locale)}>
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
              <Button look="primary" icon="plus" onClick={() => void add()}>
                {say(JOB_WORDS.common.add, locale)}
              </Button>
            </div>
          </div>
        </Card>
      )}
      {entries.length === 0 && !waiting ? (
        <EmptyState
          compact
          icon="document-check"
          title={say(JOB_WORDS.approval.none, locale)}
          description={say(JOB_WORDS.approval.noneText, locale)}
        />
      ) : (
        <ul className={styles.list}>
          {waiting && (
            <li>
              <ApprovalCard
                locale={locale}
                approval={{
                  id: "adding",
                  jobId: id,
                  title: waiting.title,
                  kind: waiting.kind as ApprovalKind,
                  state: "draft",
                  changeOrderId: null,
                  createdAt: new Date(),
                  description: waiting.description || null,
                }}
                actions={<PendingMark label={say(JOB_WORDS.common.adding, locale)} />}
              />
            </li>
          )}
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
