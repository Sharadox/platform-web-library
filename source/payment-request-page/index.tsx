import { PaymentRequestCard } from "@sharadox/platform-web-library/payment-request-card";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { PaymentRequestPageProperties } from "@sharadox/platform-web-library/payment-request-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/**
 * A payment request's page for its payer (`/<locale>/payment-request/<id>`, what the payment email opens): the amount,
 * what is paid and still to pay, the due day and Pay per method (`payment-request-read`, then
 * `payment-request-checkout-create` to the provider's page and back), in a client `PaymentRequestCard`. The plan
 * wants it to work by the email's `?link=` without signing in; no operation reads or pays a request by its link yet,
 * so a visitor without a session is asked to sign in, then comes back here.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/payment-request/[id]/page.tsx
 * <PaymentRequestPage screen={screen} paymentRequestId={(await params).id} signInHref={signInAddress(path)} />
 */
export function PaymentRequestPage({ screen, paymentRequestId, signInHref, methods }: PaymentRequestPageProperties) {
  const { locale, perform } = screen;
  const request = handleRejection(screen.read<ShownPaymentRequest>("payment-request-read", { paymentRequestId }));
  return (
    <>
      <PageFollower />
      <PlatformSection
        id="payment"
        title={say(WORK_AREA_WORDS.section.onePayment, locale)}
        description={null}
        hideTitle
        loading={say(PLATFORM_WORDS.common.loading, locale)}
        unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
      >
        <WorkSignInGate locale={locale} access={readWorkAccess(request)} signInHref={signInHref}>
          <PaymentRequestCard
            locale={locale}
            mode="client"
            perform={perform}
            request={request}
            methods={methods ?? ["card"]}
          />
        </WorkSignInGate>
      </PlatformSection>
    </>
  );
}
