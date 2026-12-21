import { Card } from "@sharadox/interface-web-library/card";
import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { PLATFORM_AREAS } from "@sharadox/platform-web-library/platform-area";

const SECTIONS = [
  { key: "now", label: "Now" },
  { key: "next", label: "Next" },
  { key: "on-hold", label: "On Hold" },
];

/** Every area a manager and a linked client may read, the feed open, with three sections and their cards. */
export default function PlatformShellFixture() {
  const areas = platformAreas({
    locale: "en",
    allowed: PLATFORM_AREAS.map((area) => area.key),
    sections: { feed: SECTIONS },
  });
  return (
    <PlatformShell locale="en" areas={areas} top={<Card>Sewing · Job 12 · 00:42</Card>}>
      {SECTIONS.map((section) => (
        <PlatformSection
          key={section.key}
          id={section.key}
          title={section.label}
          loading="Loading…"
          unavailable="This part couldn't be loaded."
        >
          <Card>
            {section.label}: a card with a long description that has to wrap on a narrow phone screen without pushing
            anything sideways.
          </Card>
        </PlatformSection>
      ))}
    </PlatformShell>
  );
}
