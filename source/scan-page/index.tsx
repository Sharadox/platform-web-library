import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import { ScanCamera } from "@sharadox/platform-web-library/scan-camera";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** The scanner page's one section (an area with one section has no side menu). */
export const SCAN_SECTIONS: readonly { key: string; label: PlatformText }[] = [
  { key: "scan", label: FEED_WORDS.section.scan },
];

/**
 * The scanner, `/<locale>/scan`, made for the phone first: what to scan, the camera and its typed code; a code opens
 * `/<locale>/s/<code>` (`ScanResultPage`). It reads nothing itself.
 *
 * @example
 * // src/app/[locale]/(platform)/scan/page.tsx
 * export default async function Page({ params }) {
 *   return <ScanPage screen={await readScreen(params)} />;
 * }
 */
export function ScanPage({ screen }: { screen: PlatformScreen }) {
  const { locale } = screen;
  return (
    <PlatformSection
      id="scan"
      title={FEED_WORDS.section.scan[locale]}
      description={FEED_WORDS.scan.hint[locale]}
      loading={PLATFORM_WORDS.common.loading[locale]}
      unavailable={PLATFORM_WORDS.common.unavailable[locale]}
    >
      <ScanCamera locale={locale} />
    </PlatformSection>
  );
}
