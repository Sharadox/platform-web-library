"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { QrCodeScanner } from "@sharadox/qr-code-web-library/qr-code-scanner";
import { scannerWords } from "@sharadox/stock-web-library/stock-words";
import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { readScanCode } from "@sharadox/platform-web-library/scan-code-read";
import { scanResultPath } from "@sharadox/platform-web-library/scan-result-path";
import styles from "./index.module.scss";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The phone's camera reading a label's QR code (qr-code-web-library's `QrCodeScanner`, with its typed code for when
 * the camera can't, in the stock library's words), then opening what the code names (`scanResultPath`): an item's tasks or a shelf. Something that
 * isn't a label says so.
 *
 * @example
 * <ScanCamera locale="en" />
 */
export function ScanCamera({ locale }: { locale: PlatformLocale }) {
  const router = useRouter();
  const [state, setState] = useState<"waiting" | "opening" | "unknown">("waiting");
  const words = FEED_WORDS.scan;
  return (
    <div className={styles.camera}>
      <QrCodeScanner
        words={{ ...scannerWords(locale), aim: words.aim[locale] }}
        onRead={(text) => {
          const code = readScanCode(text);
          setState(code ? "opening" : "unknown");
          if (code) router.push(scanResultPath(locale, code));
        }}
      />
      {state === "opening" && (
        <p role="status" className={styles.note}>
          {words.opening[locale]}
        </p>
      )}
      {state === "unknown" && (
        <p role="alert" className={styles.note}>
          {words.unknown[locale]}
        </p>
      )}
    </div>
  );
}
