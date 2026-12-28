import { cloneElement, isValidElement, type ComponentType, type ReactElement, type ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/** What a page's response does: its promises settle, and its HTML stream ends with its reads answered or refused. */
export interface PageSettleOutcome {
  promises: "settled" | "still waiting";
  answered: StreamOutcome;
  refused: StreamOutcome;
}

/** How a page's HTML stream went: it ended, it was still open at the timeout, or its shell failed. */
export type StreamOutcome = "ended" | "still open" | "failed";

/** A server component's tree, drawn: each function component called (one using hooks, a client one, is left whole). */
function drawn(node: unknown, depth = 0): unknown {
  if (Array.isArray(node)) return node.map((child) => drawn(child, depth));
  if (!isValidElement(node) || depth > 50) return node;
  const { type, props } = node as ReactElement<Record<string, unknown>>;
  if (typeof type === "function") {
    try {
      return drawn((type as (properties: unknown) => unknown)(props), depth + 1);
    } catch {
      // A client component (its hooks need React's dispatcher): the server sends its props as they are.
    }
  }
  return {
    ...node,
    props: Object.fromEntries(Object.entries(props).map(([key, value]) => [key, drawn(value, depth)])),
  };
}

/**
 * Every promise in an element tree as React Server Components would send it to the browser: in any element's props
 * (its children and a `Suspense`'s fallback included), in arrays and in plain objects. Each one must settle, or the
 * page's response never ends.
 *
 * @example
 * expect(await settleWithin(promisesIn(<SchedulePage screen={screen} … />))).toBe("settled");
 */
export function promisesIn(node: unknown): Promise<unknown>[] {
  const found: Promise<unknown>[] = [];
  const seen = new Set<unknown>();
  const walk = (value: unknown) => {
    if (value === null || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (value instanceof Promise) found.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (isValidElement(value)) walk(value.props);
    else if (Object.getPrototypeOf(value) === Object.prototype) Object.values(value).forEach(walk);
  };
  const quiet = console.error;
  console.error = () => {};
  try {
    walk(drawn(node));
  } finally {
    console.error = quiet;
  }
  return found;
}

/**
 * Whether every promise settles (resolved or rejected) within `milliseconds`.
 *
 * @example
 * expect(await settleWithin(promisesIn(tree))).toBe("settled");
 */
export async function settleWithin(promises: readonly Promise<unknown>[], milliseconds = 1000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"still waiting">((resolve) => {
    timer = setTimeout(() => resolve("still waiting"), milliseconds);
  });
  const settled = Promise.allSettled(promises).then(() => "settled" as const);
  const outcome = await Promise.race([settled, timeout]);
  clearTimeout(timer);
  return outcome;
}

/**
 * Draws a tree to HTML as a server would (`react-dom/server`'s stream, its client components included) and tells
 * whether the stream ends within `milliseconds`: a `Suspense` fallback waiting on a promise that never settles keeps
 * it open, so the browser's document never finishes loading.
 *
 * @example
 * expect(await streamWithin(<SchedulePage screen={screen} … />)).toBe("ended");
 */
export async function streamWithin(tree: ReactNode, milliseconds = 2000): Promise<StreamOutcome> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"still open">((resolve) => {
    timer = setTimeout(() => resolve("still open"), milliseconds);
  });
  const read = (async () => {
    const stream = await renderToReadableStream(tree, { signal: controller.signal, onError: () => {} });
    const reader = stream.getReader();
    while (!(await reader.read()).done);
    return "ended" as const;
  })().catch(() => "failed" as const);
  const outcome = await Promise.race([read, timeout]);
  clearTimeout(timer);
  controller.abort();
  return outcome;
}

/**
 * The screen with every read refused: each section's content then fails (as when an operation answers another shape
 * than its screen expects), and only its fallback is left in the server's HTML.
 *
 * @example
 * const refused = refusingScreen(createFixtureScreen({ results }));
 */
export function refusingScreen(screen: PlatformScreen): PlatformScreen {
  return { ...screen, read: () => Promise.reject(new Error("refused")) };
}

/**
 * The fixture's tree with its page drawn once, as the server draws a server component: the element given a `screen`
 * is called with the screen `change` makes, so the promises it hands its client components are the ones streamed.
 */
export function drawnPage(node: ReactNode, change: (screen: PlatformScreen) => PlatformScreen): ReactNode {
  if (Array.isArray(node)) return node.map((child: ReactNode) => drawnPage(child, change));
  if (!isValidElement(node)) return node;
  const { type, props } = node as ReactElement<{ screen?: PlatformScreen; children?: ReactNode }>;
  if (props.screen && typeof type === "function")
    return (type as (properties: object) => ReactNode)({ ...props, screen: change(props.screen) });
  return props.children === undefined ? node : cloneElement(node, {}, drawnPage(props.children, change));
}

/**
 * How a tree's response goes: its promises (each observed, as React Server Components do) settle, and its HTML
 * stream ends.
 *
 * @example
 * expect(await settleTree(FeedPage({ screen, filter }))).toEqual({ promises: "settled", stream: "ended" });
 */
export async function settleTree(tree: ReactNode) {
  const promises = promisesIn(tree);
  for (const promise of promises) promise.catch(() => {});
  return { promises: await settleWithin(promises), stream: await streamWithin(tree) };
}

/**
 * A page's fixture (its `test-fixture` default export) as its response would go: every promise its tree sends
 * settles, and its HTML stream ends, both with its fixture's reads answered and with every read refused.
 *
 * @example
 * expect(await settlePage(SchedulePageFixture)).toEqual({ promises: "settled", answered: "ended", refused: "ended" });
 */
export async function settlePage(Fixture: ComponentType): Promise<PageSettleOutcome> {
  const element = (Fixture as () => ReactNode)();
  const answered = await settleTree(drawnPage(element, (screen) => screen));
  const refused = await settleTree(drawnPage((Fixture as () => ReactNode)(), refusingScreen));
  return {
    promises: answered.promises === "settled" && refused.promises === "settled" ? "settled" : "still waiting",
    answered: answered.stream,
    refused: refused.stream,
  };
}
