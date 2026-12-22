import Link from "next/link";
import { Card } from "@sharadox/interface-web-library/card";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { say, STATE_TONES, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MoneySummary } from "@sharadox/platform-web-library/money-summary";
import styles from "./index.module.scss";
import type { ApprovalCardProperties } from "@sharadox/platform-web-library/approval-card/type";

/**
 * One approval as a card: its title (a link when `href` is given), its kind and state, its description, the client's
 * comment once rejected, a change order's totals before and after with the difference, and the buttons it is given.
 * Generic over who looks: the staff's job page gives Send and Withdraw, the client's page Approve and Reject.
 *
 * @example
 * // The actions sit at the card's end, wrapping on narrow screens.
 * <ApprovalCard locale="en" approval={approval} changeOrder={changeOrder} actions={<Button>Withdraw</Button>} />
 */
export function ApprovalCard({ locale, approval, changeOrder, href, actions }: ApprovalCardProperties) {
  const kind = say(WORK_WORDS.approval.kind[approval.kind], locale);
  return (
    <Card>
      <article className={styles.card} aria-labelledby={`approval-${approval.id}`}>
        <h3 id={`approval-${approval.id}`} className={styles.title}>
          {href ? <Link href={href}>{approval.title}</Link> : approval.title}
        </h3>
        <div className={styles.badges}>
          <StatusBadge>{kind}</StatusBadge>
          <StatusBadge tone={STATE_TONES.approval[approval.state]}>
            {say(WORK_WORDS.approvalState[approval.state], locale)}
          </StatusBadge>
        </div>
        {approval.description && <p className={styles.text}>{approval.description}</p>}
        {approval.rejected && <blockquote className={styles.comment}>{approval.rejected.comment}</blockquote>}
        {changeOrder && (
          <MoneySummary
            locale={locale}
            caption={kind}
            totals={[
              { key: "before", label: say(JOB_WORDS.approval.totalBefore, locale), amount: changeOrder.totalBefore },
              { key: "after", label: say(JOB_WORDS.approval.totalAfter, locale), amount: changeOrder.totalAfter },
              { key: "difference", label: say(JOB_WORDS.approval.difference, locale), amount: changeOrder.difference },
            ]}
          />
        )}
        {actions && <div className={styles.actions}>{actions}</div>}
      </article>
    </Card>
  );
}
