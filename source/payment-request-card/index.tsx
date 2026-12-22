"use client";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { PaymentRequestCard as DomainPaymentRequestCard } from "@sharadox/payment-web-library/payment-request-card";
import { PAYMENT_REQUEST_TONE } from "@sharadox/payment-web-library/payment-tone";
import { formatDay, PAYMENT_WORDS, say, stateWords } from "@sharadox/payment-web-library/payment-words";
import { isRefusal, resultOf } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import { explainPlatformRefusal } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type {
  PaymentRequestCardAllowed,
  PaymentRequestCardProperties,
  ShownPaymentRequest,
} from "@sharadox/platform-web-library/payment-request-card/type";

/**
 * A request not there yet, which payment-web-library's card draws as its skeletons (its state, amounts and due day as
 * value skeletons, no actions). Never a promise that doesn't settle: one in a fallback keeps the server's HTML stream
 * open forever.
 */
const PENDING = undefined as unknown as PaymentRequest;
const NOTHING: PaymentRequestCardAllowed = { send: false, cancel: false };

/** A request without its prices (a caller without `price:read`): its state, due day and gates, no amount at all. */
function PricelessCard({
  locale,
  request,
  title,
}: {
  locale: PaymentRequestCardProperties["locale"];
  request: ShownPaymentRequest;
  title?: string;
}) {
  return (
    <Card title={title ?? `${say(PAYMENT_WORDS.request.request, locale)} ${request.number}`}>
      <div className={styles.request}>
        <StatusBadge tone={PAYMENT_REQUEST_TONE[request.state]}>{stateWords(request.state, locale)}</StatusBadge>
        <dl className={styles.details}>
          <div>
            <dt>{say(PAYMENT_WORDS.request.dueDate, locale)}</dt>
            <dd>{formatDay(request.dueDate, locale)}</dd>
          </div>
        </dl>
        {request.gates.length > 0 && (
          <div className={styles.badges}>
            {request.gates.map((gate) => (
              <StatusBadge key={gate} tone="neutral">
                {say(gate === "start" ? PAYMENT_WORDS.request.gateStart : PAYMENT_WORDS.request.gateDelivery, locale)}
              </StatusBadge>
            ))}
          </div>
        )}
        {request.inProgress && request.state !== "paid" && (
          <StatusBadge tone="accent">{say(PAYMENT_WORDS.request.inProgress, locale)}</StatusBadge>
        )}
      </div>
    </Card>
  );
}

/** The card once the request (and, for staff, what the account may do) is there. */
function LoadedCard(
  properties: PaymentRequestCardProperties & Required<Pick<PaymentRequestCardProperties, "request">>,
) {
  const { locale, perform, mode, title, methods = ["card"], returnAddress, navigate } = properties;
  const request = properties.request instanceof Promise ? use(properties.request) : properties.request;
  const given = properties.allowed ?? NOTHING;
  const allowed = given instanceof Promise ? use(given) : given;
  if (request.amount === null) return <PricelessCard locale={locale} request={request} title={title} />;
  const paymentRequestId = request.id;
  const answer = (name: string, input: object) =>
    explainScreenAnswer(perform(name, { paymentRequestId, ...input }), locale, PAYMENT_WORDS.refusal);
  if (mode === "client")
    return (
      <DomainPaymentRequestCard
        locale={locale}
        request={request as PaymentRequest}
        {...(title === undefined ? {} : { title })}
        methods={methods}
        {...(navigate ? { navigate } : {})}
        onPay={async (method) => {
          const back = returnAddress ?? window.location.href;
          const opened = await perform("payment-request-checkout-create", {
            paymentRequestId,
            method,
            locale,
            successUrl: back,
            cancelUrl: back,
          });
          if (isRefusal(opened)) return { reason: explainPlatformRefusal(opened, locale) };
          return { url: resultOf<{ url: string }>(opened)!.url };
        }}
      />
    );
  return (
    <DomainPaymentRequestCard
      locale={locale}
      request={request as PaymentRequest}
      {...(title === undefined ? {} : { title })}
      {...(allowed.send ? { onSend: () => answer("payment-request-send", {}) } : {})}
      {...(allowed.cancel ? { onCancel: (reason: string) => answer("payment-request-cancel", { reason }) } : {})}
    />
  );
}

/**
 * One payment request on a card, shared by the Finance area, the job page and the client's pages: payment-web-library's
 * `PaymentRequestCard` (state, amount and share, paid, still to pay, due day, gates, Payment in Progress) wired to the
 * registry. `staff` shows Mark Sent (`payment-request-send`) and Cancel Request (`payment-request-cancel`) as
 * `allowed` says; `client` shows Pay per method, which makes a checkout (`payment-request-checkout-create`) and opens
 * the provider's page, coming back to this page. Without prices (amounts null, a caller without `price:read`) the card
 * shows no amount at all, never €0.00. Refusals show in words, the platform's own included.
 *
 * @example
 * <PaymentRequestCard locale="pt" mode="staff" request={screen.read("payment-request-read", { paymentRequestId })}
 *   perform={screen.perform} allowed={allowed} />
 */
export function PaymentRequestCard(properties: PaymentRequestCardProperties) {
  const pending = (
    <DomainPaymentRequestCard
      locale={properties.locale}
      request={PENDING}
      {...(properties.title === undefined ? {} : { title: properties.title })}
    />
  );
  if (properties.request === undefined) return pending;
  return (
    <Suspense fallback={pending}>
      <LoadedCard {...properties} request={properties.request} />
    </Suspense>
  );
}
