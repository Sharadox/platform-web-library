"use client";
import { Suspense, use } from "react";
import type { MayShowProperties } from "@sharadox/platform-web-library/may-show/type";

/** The content once it is known to be allowed. */
function Allowed({ allowed, children }: MayShowProperties) {
  return (allowed instanceof Promise ? use(allowed) : allowed) ? children : null;
}

/**
 * Shows a part of a page only to an account that may see it (a section of supplier orders for those who order), once
 * that is known, without holding the rest of the page back. The server still refuses what the account may not do.
 *
 * @example
 * <MayShow allowed={ways.then((way) => way.order)} loading="Loading…"><PlatformSection id="supplier-order" …>…</PlatformSection></MayShow>
 */
export function MayShow(properties: MayShowProperties) {
  return (
    <Suspense fallback={<span role="status" aria-label={properties.loading} />}>
      <Allowed {...properties} />
    </Suspense>
  );
}
