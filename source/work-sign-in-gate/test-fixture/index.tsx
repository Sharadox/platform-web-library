import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";

const SIGNED_OUT = Promise.resolve("sign-in" as const);
const NOT_YOURS = Promise.resolve("not-yours" as const);

/** A quotation opened from its email without a session, then one opened on the wrong account. */
export default function WorkSignInGateFixture() {
  return (
    <>
      <WorkSignInGate locale="en" access={SIGNED_OUT} signInHref="/en/authentication?return=%2Fen">
        <p>Hidden</p>
      </WorkSignInGate>
      <WorkSignInGate locale="en" access={NOT_YOURS} signInHref="/en/authentication">
        <p>Hidden</p>
      </WorkSignInGate>
    </>
  );
}
