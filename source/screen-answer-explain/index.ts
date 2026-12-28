import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal } from "@sharadox/platform-web-library/platform-words";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * An operation's answer as a domain library's screen takes it (`ScreenAnswer`), its refusal ready for that screen's
 * words: a reason the library knows (`known`, its words' refusal table) stays its key; any other (the platform's own,
 * such as `authentication` when a refund needs a fresh Authentication, or another library's) comes already in words
 * (`explainPlatformRefusal`), which the payment and referral screens show as they are given.
 *
 * @example
 * onRefund={(payment, refund) =>
 *   explainScreenAnswer(perform("payment-refund", { paymentId: payment.id, ...refund }), locale, PAYMENT_WORDS.refusal)}
 */
export async function explainScreenAnswer(
  answer: Promise<PlatformScreenAnswer>,
  locale: PlatformLocale,
  known: Readonly<Record<string, unknown>>,
): Promise<ScreenAnswer> {
  const given = await answer;
  if (!isRefusal(given)) return null;
  const reason = Object.hasOwn(known, given.reason) ? given.reason : explainPlatformRefusal(given, locale);
  return given.retryAfterSeconds === undefined ? { reason } : { reason, retryAfterSeconds: given.retryAfterSeconds };
}
