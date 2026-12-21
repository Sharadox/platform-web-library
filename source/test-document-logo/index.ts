/**
 * A logo for tests: a 1 × 1 black PNG, shown at 28 × 28 (a document's or an email's `branding.logo`).
 *
 * @example
 * const configuration = { ...EXAMPLE_PLATFORM_CONFIGURATION, documents: { ...documents, branding: { logo: TEST_DOCUMENT_LOGO } } };
 */
export const TEST_DOCUMENT_LOGO = {
  light: Uint8Array.from(
    atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="),
    (character) => character.charCodeAt(0),
  ),
  width: 28,
  height: 28,
};
