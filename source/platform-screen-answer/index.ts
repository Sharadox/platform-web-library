import type { ScreenAnswer, ScreenRefusal } from "@sharadox/interface-web-library/screen-action/type";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";

/**
 * Whether an answer is a refusal.
 *
 * @example
 * if (isRefusal(answer)) explainPlatformRefusal(answer, locale);
 */
export function isRefusal(answer: PlatformScreenAnswer): answer is ScreenRefusal {
  return "reason" in answer;
}

/**
 * An answer's result, or undefined when refused.
 *
 * @example
 * const created = resultOf<{ jobId: string }>(await perform("job-create", input));
 */
export function resultOf<Result>(answer: PlatformScreenAnswer): Result | undefined {
  return isRefusal(answer) ? undefined : (answer.result as Result);
}

/**
 * An operation's answer as the domain libraries' screens take it (`ScreenAnswer`: null once done, else the refusal).
 *
 * @example
 * <FeedView onStart={(taskId) => toScreenAnswer(perform("task-start", { taskId }))} … />
 */
export async function toScreenAnswer(answer: Promise<PlatformScreenAnswer>): Promise<ScreenAnswer> {
  const given = await answer;
  if (!isRefusal(given)) return null;
  return given.retryAfterSeconds === undefined
    ? { reason: given.reason }
    : { reason: given.reason, retryAfterSeconds: given.retryAfterSeconds };
}
