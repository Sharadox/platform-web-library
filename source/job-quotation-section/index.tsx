"use client";
import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { use, useMemo, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { QuotationEditor } from "@sharadox/work-web-library/quotation-editor";
import { say as sayWork, STATE_TONES, WORK_WORDS, writeDay, writeMoney } from "@sharadox/work-web-library/work-words";
import { useJobAction, useJobCall } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { resultOf } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { JobQuotationSectionProperties } from "@sharadox/platform-web-library/job-quotation-section/type";

/** The states a job's lines may still be changed in: before a quotation is accepted. */
const EDITABLE = new Set(["draft", "quoted"]);

/**
 * A job's quotations: each version with its number, state, validity and total (nothing when prices are hidden),
 * Send for a draft and Withdraw for a draft or sent one (`quotation-send`, `quotation-withdraw`); then the lines and
 * prices in work-web-library's `QuotationEditor` (Add Item, prices, discounts, VAT and totals, and Send, which
 * freezes a new version and sends it: `quotation-freeze`, then `quotation-send`), editable only before acceptance
 * and for an account that may change quotations. Each change reads the page again.
 *
 * @example
 * <JobQuotationSection locale="en" perform={perform} currency="EUR" validityDays={30} job={job} quotations={quotations} … />
 */
export function JobQuotationSection({
  locale,
  perform,
  currency,
  validityDays,
  job: jobPromise,
  quotations,
  items,
  totals,
  itemTypes,
  mayWrite,
  numberingStyle,
}: JobQuotationSectionProperties) {
  const job = use(jobPromise);
  const versions = use(quotations);
  const write = use(mayWrite);
  const types = use(itemTypes);
  const run = useJobAction(locale);
  const call = useJobCall(perform, locale, WORK_WORDS.refusal);
  const [pending, setPending] = useState<string | null>(null);
  const discounts = useMemo(() => Promise.resolve(job.discounts), [job]);
  const act = async (quotation: QuotationSummary, name: "quotation-send" | "quotation-withdraw") => {
    setPending(`${name}:${quotation.id}`);
    await run(
      () => perform(name, { quotationId: quotation.id }),
      say(name === "quotation-send" ? JOB_WORDS.quotation.sent : JOB_WORDS.quotation.withdrawn, locale),
    );
    setPending(null);
  };
  const send = async () => {
    const frozen = await perform("quotation-freeze", { jobId: job.id, validityDays });
    const created = resultOf<{ quotationId: string }>(frozen);
    // The editor says a work refusal itself; any other (the terms not ready yet) comes in words.
    if (!created) return explainScreenAnswer(Promise.resolve(frozen), locale, WORK_WORDS.refusal);
    return call("quotation-send", { quotationId: created.quotationId });
  };
  return (
    <div className={styles.section}>
      {versions.length === 0 ? (
        <EmptyState
          compact
          icon="document-check"
          title={say(JOB_WORDS.quotation.none, locale)}
          description={say(JOB_WORDS.quotation.noneText, locale)}
        />
      ) : (
        <ul className={styles.versions} aria-label={say(JOB_WORDS.quotation.versions, locale)}>
          {versions.map((quotation) => (
            <li key={quotation.id}>
              <Card
                action={
                  write &&
                  (quotation.state === "draft" || quotation.state === "sent") && (
                    <div className={styles.buttons}>
                      {quotation.state === "draft" && (
                        <Button
                          look="primary"
                          icon="email"
                          pending={pending === `quotation-send:${quotation.id}`}
                          onClick={() => void act(quotation, "quotation-send")}
                        >
                          {say(JOB_WORDS.quotation.send, locale)}
                        </Button>
                      )}
                      <Button
                        look="secondary"
                        icon="close"
                        pending={pending === `quotation-withdraw:${quotation.id}`}
                        onClick={() => void act(quotation, "quotation-withdraw")}
                      >
                        {say(JOB_WORDS.quotation.withdraw, locale)}
                      </Button>
                    </div>
                  )
                }
              >
                <div className={styles.version}>
                  <h3 className={styles.number}>
                    {writeDocumentNumber("quotation", quotation.number, locale, numberingStyle)} ·{" "}
                    {say(JOB_WORDS.quotation.version, locale)} {quotation.version}
                  </h3>
                  <div className={styles.meta}>
                    <StatusBadge tone={STATE_TONES.quotation[quotation.state]}>
                      {sayWork(WORK_WORDS.quotationState[quotation.state], locale)}
                    </StatusBadge>
                    <span>
                      {say(JOB_WORDS.quotation.validUntil, locale)} {writeDay(quotation.validUntil, locale)}
                    </span>
                    {quotation.total && (
                      <strong>
                        {say(JOB_WORDS.quotation.total, locale)} {writeMoney(quotation.total, locale)}
                      </strong>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <h3 className={styles.heading}>{say(JOB_WORDS.quotation.editor, locale)}</h3>
      <QuotationEditor
        locale={locale}
        currency={currency}
        items={items}
        totals={totals}
        discounts={discounts}
        itemTypes={types}
        editable={write && EDITABLE.has(job.state)}
        onItemAdd={(item) => call("item-create", { jobId: job.id, ...item })}
        onItemRemove={(itemId) => call("item-cancel", { itemId })}
        onPriceSet={(itemId, unitAmount) => call("item-price-set", { itemId, unitAmount: unitAmount.amount })}
        onDiscountAdd={(discount) => call("discount-create", { jobId: job.id, ...discount })}
        onDiscountRemove={(discountId) => call("discount-delete", { discountId })}
        onSend={send}
      />
    </div>
  );
}
