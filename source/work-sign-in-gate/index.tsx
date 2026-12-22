"use client";
import { use } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { WorkSignInGateProperties } from "@sharadox/platform-web-library/work-sign-in-gate/type";

const GATE = {
  "sign-in": { icon: "lock", title: WORK_AREA_WORDS.gate.signInTitle, text: WORK_AREA_WORDS.gate.signInText },
  "not-yours": { icon: "user", title: WORK_AREA_WORDS.gate.notYours, text: WORK_AREA_WORDS.gate.notYoursText },
  missing: { icon: "document-check", title: WORK_AREA_WORDS.gate.missing, text: WORK_AREA_WORDS.gate.missingText },
} as const;

/**
 * A client page's gate: its content once the thing is the caller's, else one card saying why not: a visitor without
 * a session (arriving by an email's `?link=`) is asked to sign in with the email it was sent to, an account it isn't
 * for is told so (with Sign In, to switch), a missing thing says it is gone. Sign In leads to the site's sign-in page,
 * which comes back here. A `quiet` gate shows nothing instead, for the page's other sections.
 *
 * @example
 * <WorkSignInGate locale="pt" access={readWorkAccess(quotation)} signInHref="/pt/authentication?return=…">
 *   <WorkQuotationView … />
 * </WorkSignInGate>
 */
export function WorkSignInGate({ locale, access, signInHref, quiet, children }: WorkSignInGateProperties) {
  const state = use(access);
  if (state === "open") return <>{children}</>;
  if (quiet) return null;
  const gate = GATE[state];
  return (
    <Card>
      <div className={styles.gate}>
        <EmptyState
          icon={gate.icon}
          title={say(gate.title, locale)}
          description={say(gate.text, locale)}
          headingLevel={2}
          {...(signInHref && state !== "missing"
            ? {
                action: (
                  <Button href={signInHref} look="primary">
                    {say(WORK_AREA_WORDS.gate.signIn, locale)}
                  </Button>
                ),
              }
            : {})}
        />
      </div>
    </Card>
  );
}
