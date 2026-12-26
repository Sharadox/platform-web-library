import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { prerender } from "react-dom/static";

/** The process's time zone while the server draws, and while the browser hydrates. */
export interface HydrationTimeZones {
  /** The server's (Vercel's is UTC). Default `UTC`. */
  serverTimeZone?: string;
  /** The browser's. Default `Asia/Singapore`, far from the server's, so a date written on the process's clock shows. */
  browserTimeZone?: string;
}

/**
 * Puts each boundary's streamed content in its place, as React's inline script does in the browser: the boundary's
 * fallback (between its `<!--$?-->` marker and its `<!--/$-->`) is replaced with its hidden segment's nodes.
 */
function revealSegments(container: HTMLElement) {
  for (const script of container.querySelectorAll("script")) script.remove();
  for (let template = container.querySelector("template[id^='B:']"); template;) {
    const segment = container.querySelector(`[id='S:${template.id.slice(2)}']`)!;
    const start = template.previousSibling as Comment;
    let depth = 0;
    for (let node = template.nextSibling; node;) {
      const next = node.nextSibling;
      if (node.nodeType === 8) {
        const data = (node as Comment).data;
        if (data === "/$" && depth === 0) {
          node.before(...segment.childNodes);
          break;
        }
        depth += data === "/$" ? -1 : data.startsWith("$") ? 1 : 0;
      }
      node.remove();
      node = next;
    }
    start.data = "$";
    template.remove();
    segment.remove();
    template = container.querySelector("template[id^='B:']");
  }
}

/**
 * Draws a tree to HTML as the server would, in the server's time zone (every `Suspense` boundary finished, so its content is in the HTML), puts
 * it in the document, and hydrates it as the browser would, in another time zone: every mismatch React reports (an error it recovers from,
 * or a console error) is returned, empty when the browser's first draw is the server's.
 *
 * @example
 * expect(await hydrationProblems(WorkJobPage({ screen, jobId }))).toEqual([]);
 */
export async function hydrationProblems(
  tree: ReactNode,
  { serverTimeZone = "UTC", browserTimeZone = "Asia/Singapore" }: HydrationTimeZones = {},
): Promise<string[]> {
  const problems: string[] = [];
  const zone = process.env.TZ;
  process.env.TZ = serverTimeZone;
  const { prelude } = await prerender(tree, {
    onError: (error) => void problems.push(`server: ${String((error as Error).stack ?? error)}`),
  });
  const html = await new Response(prelude).text();
  process.env.TZ = browserTimeZone;
  const container = document.createElement("div");
  container.innerHTML = html;
  revealSegments(container);
  document.body.append(container);
  const quiet = console.error;
  console.error = (...values: unknown[]) => {
    const text = values.map(String).join(" ");
    // Only what hydration reports: a test's other leftovers (another tree's warnings) aren't this page's.
    if (/hydrat|did not match|server rendered/i.test(text)) problems.push(text);
  };
  try {
    await act(async () => {
      hydrateRoot(container, tree, {
        onRecoverableError: (error) => problems.push(String((error as Error).message ?? error)),
      });
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
  } finally {
    console.error = quiet;
    container.remove();
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
  return problems;
}
