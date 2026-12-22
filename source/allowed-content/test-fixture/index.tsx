import { Card } from "@sharadox/interface-web-library/card";
import { AllowedContent } from "@sharadox/platform-web-library/allowed-content";

/** Allowed, then not: the content, then the note in its place. */
export default function AllowedContentFixture() {
  return (
    <>
      <AllowedContent allowed={Promise.resolve(true)} notice="This part isn't available to your account.">
        <Card title="Suppliers">Tecidos e Passamanarias do Algarve, Lda.</Card>
      </AllowedContent>
      <AllowedContent allowed={Promise.resolve(false)} notice="This part isn't available to your account.">
        <Card title="Referrers">Rui Costa</Card>
      </AllowedContent>
    </>
  );
}
