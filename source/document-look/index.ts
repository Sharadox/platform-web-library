import { registerPdfFonts } from "@sharadox/pdf-web-library/pdf-font-register";
import type { DocumentLook } from "@sharadox/platform-web-library/document-look/type";
import type { PlatformBranding } from "@sharadox/platform-web-library/platform-configuration/type";

/** The bars' color unless the branding gives one. */
export const DOCUMENT_BAR_COLOR = "#000000";
/** The alternate rows' color unless the branding gives one. */
export const DOCUMENT_STRIPE_COLOR = "#F2F2F2";

/**
 * The look of a company's documents from its branding, its fonts registered (once per family): Helvetica, black bars
 * and light gray stripes unless it says otherwise.
 *
 * @example
 * const look = readDocumentLook(configuration.documents.branding); // { fontFamily: "Geist", barColor: "#000000", … }
 */
export function readDocumentLook(branding: PlatformBranding): DocumentLook {
  if (branding.fonts) registerPdfFonts(branding.fonts);
  return {
    fontFamily: branding.fontFamily ?? "Helvetica",
    barColor: branding.barColor ?? DOCUMENT_BAR_COLOR,
    barTextColor: "#FFFFFF",
    stripeColor: branding.stripeColor ?? DOCUMENT_STRIPE_COLOR,
  };
}
