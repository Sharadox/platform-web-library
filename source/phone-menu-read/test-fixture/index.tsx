import { useState } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { PLATFORM_AREAS, platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";

/** A site's bar as menu-web-library's `useMenu` marks it: its toggle shows below 900 px, its open menu has a slot. */
function PhoneBar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <style>{`@media (min-width: 900px) { [data-menu-toggle] { display: none; } }
        #menu { position: fixed; inset: 48px 0 0; z-index: 9; overflow-y: auto; padding: 24px; background: #000; color: #fff; }`}</style>
      <header style={{ height: 48 }}>
        <button type="button" data-menu-toggle="" aria-expanded={open} onClick={() => setOpen((now) => !now)}>
          Menu
        </button>
      </header>
      {open && (
        <nav id="menu" aria-label="Site">
          <div data-menu-slot="" />
          <a href="#about">About</a>
        </nav>
      )}
    </>
  );
}

/** Every area, under a site's bar with a phone menu: on a phone they go into the menu. */
export default function PhoneMenuFixture() {
  const areas = platformAreas({ locale: "en", allowed: PLATFORM_AREAS.map((area) => area.key) });
  return (
    <>
      <PhoneBar />
      <PlatformShell locale="en" areas={areas}>
        <Card>The feed's cards.</Card>
      </PlatformShell>
    </>
  );
}
