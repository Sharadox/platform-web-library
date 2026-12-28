"use client";
import { useCallback, useRef, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { accountSiteAddress } from "@sharadox/platform-web-library/account-site-address";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { IdentityConfirm } from "@sharadox/platform-web-library/identity-confirm/type";
import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** The dialog's words, in English and European Portuguese. */
export const IDENTITY_CONFIRM_WORDS = {
  title: { en: "Confirm It's You", pt: "Confirme Que É Você" },
  text: {
    en: "This needs a fresh Authentication. Confirm it's you on your account (it opens in a new tab), then come back and press Try Again.",
    pt: "Isto precisa de uma Autenticação recente. Confirme que é você na sua conta (abre num novo separador) e depois volte e carregue em Tentar Novamente.",
  },
  confirm: { en: "Confirm It's You", pt: "Confirme Que É Você" },
  retry: { en: "Try Again", pt: "Tentar Novamente" },
  cancel: { en: "Cancel", pt: "Cancelar" },
  close: { en: "Close", pt: "Fechar" },
} as const satisfies Record<string, PlatformText>;

const WORDS = IDENTITY_CONFIRM_WORDS;

/**
 * Confirm It's You for a screen's actions: an action refused for a fresh Authentication (`authentication`, a refund
 * for one) opens a dialog that leads to the account site's own confirmation (`/<locale>/authentication?confirm`, which
 * lists every Authentication Method and comes back to this page), in a new tab so nothing here is lost, then Try
 * Again runs the action again; Cancel answers the refusal.
 *
 * @example
 * const { dialog, confirming } = useIdentityConfirm("en");
 * const answer = await confirming(() => perform("payment-refund", input));
 */
export function useIdentityConfirm(locale: PlatformLocale): IdentityConfirm {
  const [asking, setAsking] = useState(false);
  const answer = useRef<((retry: boolean) => void) | null>(null);
  const done = (retry: boolean) => {
    setAsking(false);
    answer.current?.(retry);
    answer.current = null;
  };
  const confirming = useCallback<IdentityConfirm["confirming"]>(async (run) => {
    for (;;) {
      const answered = await run();
      if (!isRefusal(answered) || answered.reason !== "authentication") return answered;
      const retry = await new Promise<boolean>((resolve) => {
        answer.current = resolve;
        setAsking(true);
      });
      if (!retry) return answered;
    }
  }, []);
  // Asked only in the browser (an action's refusal): this page, to come back to once confirmed.
  const here = asking ? window.location.href : "";
  const href = `${here && accountSiteAddress(here)}/${locale}/authentication?confirm&return=${encodeURIComponent(here)}`;
  const dialog = (
    <Dialog
      open={asking}
      onClose={() => done(false)}
      title={say(WORDS.title, locale)}
      closeLabel={say(WORDS.close, locale)}
    >
      <div className={styles.content}>
        <p>{say(WORDS.text, locale)}</p>
        <div className={styles.buttons}>
          {/* Always a new tab, also on a local server (one origin): this page keeps the action to try again. */}
          <Button href={href} look="primary" icon="lock" target="_blank" rel="noopener noreferrer">
            {say(WORDS.confirm, locale)}
          </Button>
          <Button look="secondary" icon="refresh" onClick={() => done(true)}>
            {say(WORDS.retry, locale)}
          </Button>
          <Button look="plain" onClick={() => done(false)}>
            {say(WORDS.cancel, locale)}
          </Button>
        </div>
      </div>
    </Dialog>
  );
  return { dialog, confirming };
}
