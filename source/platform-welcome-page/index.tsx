import { Button } from "@sharadox/interface-web-library/button";
import { isPlatformLocale, say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { PlatformWelcomePageProperties } from "@sharadox/platform-web-library/platform-welcome-page/type";

/**
 * The platform's signed-out home (`/<locale>` without a session): what the platform is for a client, what they do
 * there (accept quotations, pay, approve, choose visit times, follow each piece, download invoices), and Sign In,
 * in the default locale (English) when given one it doesn't know, centered in the whole width it is given (by flex, never by margins a site's reset takes away). No hooks and no data:
 * the site draws it at once.
 *
 * @example
 * // src/app/[locale]/page.tsx, signed out
 * <PlatformWelcomePage locale={locale} signInHref={signInAddress(`/${locale}`)} />
 */
export function PlatformWelcomePage({ locale: given, signInHref }: PlatformWelcomePageProperties) {
  // An address outside every route (a 404 drawn in this layout) may bring no known locale: the default, English.
  const locale = isPlatformLocale(given) ? given : "en";
  const words = WORK_AREA_WORDS.welcome;
  return (
    <section className={styles.welcome} aria-labelledby="platform-welcome-title">
      <div className={styles.content}>
        <h1 id="platform-welcome-title" className={styles.title}>
          {say(words.title, locale)}
        </h1>
        <p className={styles.text}>{say(words.text, locale)}</p>
        <ul className={styles.points}>
          {words.points[locale].map((point) => (
            <li key={point} className={styles.point}>
              {point}
            </li>
          ))}
        </ul>
        <div className={styles["sign-in"]}>
          <Button href={signInHref} look="primary">
            {say(WORK_AREA_WORDS.gate.signIn, locale)}
          </Button>
          <p className={styles.note}>{say(words.signInText, locale)}</p>
        </div>
      </div>
    </section>
  );
}
