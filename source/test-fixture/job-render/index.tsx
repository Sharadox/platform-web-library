import { act, render } from "@testing-library/react";
import { Suspense } from "react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import type { ReactNode } from "react";

/**
 * Draws a Jobs screen as a page does (notifications, a `Suspense` around it) and waits for its data, for unit tests.
 *
 * @example
 * await renderJob(<JobSummary … />);
 */
export async function renderJob(element: ReactNode) {
  let result: ReturnType<typeof render> | undefined;
  await act(async () => {
    result = render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <Suspense fallback={<p>Waiting</p>}>{element}</Suspense>
      </ToastProvider>,
    );
  });
  return result!;
}
