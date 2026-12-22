import { PlatformWelcomePage } from "@sharadox/platform-web-library/platform-welcome-page";

/** The platform's signed-out home, as a client opens it from an email on the phone. */
export default function PlatformWelcomePageFixture() {
  return <PlatformWelcomePage locale="en" signInHref="/en/authentication?return=%2Fen" />;
}
