"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CommandSearch } from "@sharadox/interface-web-library/command-search";
import { SideMenu } from "@sharadox/interface-web-library/side-menu";
import { useScrollFade } from "@sharadox/interface-web-library/scroll-fade";
import { WORK_JOB_SECTIONS } from "@sharadox/platform-web-library/work-area-words";
import { glideTo } from "@sharadox/scroll-web-library/glide";
import { platformAreaGroups, platformAreaOfPath } from "@sharadox/platform-web-library/platform-area";
import { usePhoneMenu } from "@sharadox/platform-web-library/phone-menu-read";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { PlatformAreaSection } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformPageSection } from "@sharadox/platform-web-library/platform-page-section/type";
import type { PlatformShellProperties } from "@sharadox/platform-web-library/platform-shell/type";

/** How long a jump holds its section in place while the page above it is still filling in. */
const HOLD_MILLISECONDS = 2_500;
/** The section being read is the last one whose top has passed this share of the screen's height. */
const READING_LINE = 0.3;

/**
 * The pages of one thing in an area (`/<locale>/<segment>/<id>`) and their own sections: a client's job page. Any
 * other page of one thing has no section menu (a job's page has its parts as tabs): never its area's list sections.
 */
const THING_SECTIONS: Readonly<Record<string, readonly PlatformPageSection[]>> = {
  work: WORK_JOB_SECTIONS,
};
/** The segments whose pages of one thing draw their own main heading (a job's number, an item's name). */
const OWN_HEADING = new Set(["job", "item"]);
/** The areas whose own page draws its main heading (Home greets the reader). */
const OWN_AREA_HEADING = new Set(["home"]);
/** Where the side menu remembers whether it is folded, on this browser. */
const MENU_MEMORY = "platform-side-menu";

/** A click the browser should handle itself (a new tab or window). */
const ownClick = (event: MouseEvent) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** Where the page must be for a section to sit at the top, under the site's bar (its scroll margin). */
const topOf = (element: HTMLElement) =>
  element.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(element).scrollMarginTop) || 0);

/**
 * The area's sections to jump to: down the end side on wide screens; across, above the page, on narrower ones,
 * scrolling sideways with the edge that has more past it faded (`useScrollFade`) instead of a hard cut.
 */
function SectionMenu({ label, children }: { label: string; children: ReactNode }) {
  const menu = useRef<HTMLElement>(null);
  useScrollFade(menu);
  return (
    <nav ref={menu} className={styles.sections} aria-label={label}>
      <ul>{children}</ul>
    </nav>
  );
}

/**
 * The platform as an application: a side menu of the areas the account may read, in groups (Work, Clients, Company,
 * Your Space: `platformAreaGroups`), folding to its icons with tips (remembered on the browser), with the search that
 * opens anything above it (`search`, and Ctrl+K or Cmd+K); while the site's phone menu shows, both live inside it
 * instead (`usePhoneMenu`), at full size. Beside it, what every page keeps on top (the running timer), and the open
 * area as one page, its heading and its sections, with a section menu (sticky beside them; across, on narrower
 * screens) that glides to each, even in the middle of another glide, and marks the one being read as the page
 * scrolls. Without any area, nothing but the page (no menu, no line). Put it in a layout: it stays while only the
 * area's page changes, so whatever is open around it stays open. A page inside an area (`/job/12`) is in its area.
 *
 * @example
 * <PlatformShell locale="en" areas={platformAreas({ locale, allowed })} top={<TimerBar … />} search={search}>{children}</PlatformShell>
 */
export function PlatformShell({ locale, areas, top, search, suggestions, children }: PlatformShellProperties) {
  const path = usePathname();
  const phone = usePhoneMenu();
  const key = platformAreaOfPath(path);
  const open = areas.find((area) => area.key === key);
  // `/<locale>/<segment>`: the area's page, with its sections; deeper, the page of one thing, with its own (or none).
  const [, , segment = "", ...rest] = path.split("/");
  const thing = rest.some(Boolean);
  const thingSections: PlatformAreaSection[] = thing
    ? rest.length === 1
      ? (THING_SECTIONS[segment] ?? []).map((section) => ({
          key: section.key,
          label: say(section.label, locale),
          href: `#${section.key}`,
        }))
      : []
    : [];
  // A thing's page draws only the sections the account may see: the side menu lists those it drew.
  const [drawn, setDrawn] = useState<string>();
  const listed = thing
    ? thingSections.filter((section) => drawn === undefined || drawn.split(" ").includes(section.key))
    : (open?.sections ?? []);
  const sections = open && listed.length > 1 ? listed : [];
  const heading = open && !(thing && OWN_HEADING.has(segment)) && !(!thing && OWN_AREA_HEADING.has(open.key));
  const [current, setCurrent] = useState<string | undefined>(sections[0]?.key);
  const keys = sections.map((section) => section.key).join(" ");
  // Another area's sections: the mark starts again on its first.
  const [markedKeys, setMarkedKeys] = useState(keys);
  if (markedKeys !== keys) {
    setMarkedKeys(keys);
    setCurrent(sections[0]?.key);
  }
  const content = useRef<HTMLDivElement>(null);
  const thingKeys = thingSections.map((section) => section.key).join(" ");
  // Which of the thing's sections the page has drawn, again as it streams in.
  useEffect(() => {
    if (!thingKeys || !content.current) return;
    const look = () =>
      setDrawn(
        thingKeys
          .split(" ")
          .filter((id) => document.getElementById(id))
          .join(" "),
      );
    look();
    const observer = new MutationObserver(look);
    observer.observe(content.current, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [thingKeys]);
  const release = useRef<() => void>(() => {});
  // While a jump holds its section, the mark stays on it.
  const holding = useRef(false);
  useEffect(() => () => release.current(), []);

  // The section being read: the last whose top has passed the reading line (the last one at the bottom of the page).
  useEffect(() => {
    const list = keys ? keys.split(" ") : [];
    if (list.length === 0) return;
    const hash = window.location.hash.slice(1);
    let frame = 0;
    // An address with a section opens there, marked (on the next frame, once the page is drawn).
    if (list.includes(hash)) {
      document.getElementById(hash)?.scrollIntoView({ block: "start" });
      frame = requestAnimationFrame(() => {
        frame = 0;
        setCurrent(hash);
      });
    }
    const read = () => {
      frame = 0;
      if (holding.current) return;
      const elements = list.map((id) => document.getElementById(id)).filter((element) => element !== null);
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const passed = elements.filter(
        (element) => element.getBoundingClientRect().top <= window.innerHeight * READING_LINE,
      );
      const reading = bottom && window.scrollY > 0 ? elements.at(-1) : (passed.at(-1) ?? elements[0]);
      if (reading) setCurrent(reading.id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [keys]);

  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (ownClick(event)) return;
    event.preventDefault();
    // Through the page's smooth scrolling: a glide under way is taken over, never fought. A section not there yet (the
    // area's page still on its way) is glided to once it shows.
    const element = document.getElementById(id);
    if (element) glideTo(topOf(element));
    window.history.replaceState(null, "", `#${id}`);
    setCurrent(id);
    hold(id);
  };

  // Sections above may still be loading: as they fill in, the glide is aimed again at the jumped-to section, until
  // the reader scrolls or a moment passes.
  const hold = (id: string) => {
    release.current();
    holding.current = true;
    const observer = new ResizeObserver(() => {
      const element = document.getElementById(id);
      if (element) glideTo(topOf(element));
    });
    observer.observe(content.current!);
    const stop = () => {
      holding.current = false;
      observer.disconnect();
      clearTimeout(timer);
      for (const event of ["wheel", "touchstart", "keydown"]) window.removeEventListener(event, stop);
    };
    const timer = setTimeout(stop, HOLD_MILLISECONDS);
    for (const event of ["wheel", "touchstart", "keydown"]) window.addEventListener(event, stop, { passive: true });
    release.current = stop;
  };

  const label = say(PLATFORM_WORDS.area.main, locale);
  const groups = platformAreaGroups(areas, locale).map((group) => ({
    key: group.key,
    label: group.label,
    items: group.areas.map((area) => ({
      key: area.key,
      label: area.label,
      href: area.href,
      icon: area.icon,
      current: area.key === key,
    })),
  }));
  const menuWords = {
    collapse: say(PLATFORM_WORDS.menu.collapse, locale),
    expand: say(PLATFORM_WORDS.menu.expand, locale),
  };
  /** The search that opens anything (only one listens for Ctrl+K: the side menu's, or the phone menu's). */
  const searchButton = (shortcut: boolean) =>
    search && (
      <CommandSearch
        words={{
          open: say(PLATFORM_WORDS.search.open, locale),
          title: say(PLATFORM_WORDS.search.title, locale),
          placeholder: say(PLATFORM_WORDS.search.placeholder, locale),
          close: say(PLATFORM_WORDS.search.close, locale),
          empty: say(PLATFORM_WORDS.search.empty, locale),
          loading: say(PLATFORM_WORDS.search.loading, locale),
          results: say(PLATFORM_WORDS.search.results, locale),
        }}
        search={(query) => search(query)}
        suggestions={suggestions ?? []}
        shortcut={shortcut}
      />
    );
  const menu = groups.length > 0;

  return (
    <div className={styles.shell} data-menu={menu || undefined}>
      {/* With the site's phone menu showing (a phone), the areas live in it, never beside the page. */}
      {menu && (
        <aside className={styles.side} hidden={phone.shown || undefined}>
          <SideMenu
            label={label}
            groups={groups}
            words={menuWords}
            memory={MENU_MEMORY}
            top={searchButton(!phone.shown)}
          />
        </aside>
      )}
      {menu &&
        phone.slot &&
        createPortal(
          <div className={styles.menuAreas}>
            <SideMenu
              label={label}
              groups={groups}
              words={menuWords}
              look="full"
              onNavigate={phone.close}
              top={searchButton(false)}
            />
          </div>,
          phone.slot,
        )}
      <div className={styles.main}>
        {top}
        {heading && (
          <div key={key} className={styles.head}>
            <h1 className={styles.title}>{open.label}</h1>
            <p className={styles.description}>{open.description}</p>
          </div>
        )}
        <div className={styles.body} data-sections={sections.length > 0 || undefined}>
          {sections.length > 0 && (
            <SectionMenu label={say(PLATFORM_WORDS.area.sections, locale)}>
              {sections.map((section) => (
                <li key={section.key}>
                  <a
                    href={section.href}
                    aria-current={section.key === current ? "true" : undefined}
                    onClick={(event) => jump(event, section.key)}
                  >
                    {section.label}
                  </a>
                </li>
              ))}
            </SectionMenu>
          )}
          <div key={key} ref={content} className={styles.content}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
