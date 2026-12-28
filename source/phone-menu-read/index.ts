"use client";
import { useSyncExternalStore } from "react";
import type { PhoneMenu } from "@sharadox/platform-web-library/phone-menu-read/type";

/** Hears every change that may show or hide the toggle, or open or close the menu. */
function subscribe(changed: () => void): () => void {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-fit", "aria-expanded", "class", "style", "hidden"],
  });
  addEventListener("resize", changed);
  return () => {
    observer.disconnect();
    removeEventListener("resize", changed);
  };
}

const toggleOf = () => document.querySelector<HTMLElement>("[data-menu-toggle]");
const shownNow = () => {
  const toggle = toggleOf();
  return toggle !== null && getComputedStyle(toggle).display !== "none";
};
const slotNow = () => document.querySelector("[data-menu-slot]");
const close = () => document.querySelector<HTMLElement>('[data-menu-toggle][aria-expanded="true"]')?.click();

/**
 * The site's phone menu, as menu-web-library's `useMenu` marks it: whether its toggle (`[data-menu-toggle]`) shows,
 * its slot (`[data-menu-slot]`, inside the open menu) for a page's own menu to go into (a portal), and a way to close
 * it (a tap on a link drawn there, which the menu's own closer never hears). On the server, and without a phone menu,
 * none.
 *
 * @example
 * const phone = usePhoneMenu();
 * phone.slot && createPortal(<nav>…</nav>, phone.slot);
 */
export function usePhoneMenu(): PhoneMenu {
  const shown = useSyncExternalStore(subscribe, shownNow, () => false);
  const slot = useSyncExternalStore(subscribe, slotNow, () => null);
  return { shown, slot, close };
}
