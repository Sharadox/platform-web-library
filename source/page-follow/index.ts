"use client";
import { useEffect, useRef } from "react";
import { usePageRefresh } from "@sharadox/platform-web-library/page-refresh";

/**
 * Keeps a page up to date with what others change, without reloading it and without a paid realtime service: reads
 * the page's data again (`usePageRefresh`: `router.refresh()` in a transition, the page as it was meanwhile) as soon as
 * the tab is seen again, the window has the focus back or the browser brings the page back from its cache (Back), and
 * every `everySeconds` (30 by default) while the tab is seen; never while it is hidden, and never while a refresh is
 * still on its way. Stops when the page is left.
 *
 * @example
 * usePageFollow(); // a job's page: the client's acceptance shows within 30 seconds, or at once on coming back
 */
export function usePageFollow(everySeconds = 30): void {
  const refresh = usePageRefresh();
  const pending = useRef(false);
  useEffect(() => {
    const read = () => {
      if (pending.current || document.visibilityState === "hidden") return;
      pending.current = true;
      void refresh().finally(() => (pending.current = false));
    };
    const seen = () => {
      if (document.visibilityState === "visible") read();
    };
    // Brought back from the browser's page cache (Back), the page is as it was when left: read it again.
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) read();
    };
    const timer = setInterval(read, everySeconds * 1000);
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("focus", read);
    window.addEventListener("pageshow", restored);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("focus", read);
      window.removeEventListener("pageshow", restored);
    };
  }, [refresh, everySeconds]);
}
