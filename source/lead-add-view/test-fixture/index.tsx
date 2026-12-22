import { LeadAddView } from "@sharadox/platform-web-library/lead-add-view";

/** Add Lead, for an account that may add leads. */
export default function LeadAddViewFixture() {
  return <LeadAddView locale="en" allowed={Promise.resolve(true)} perform={async () => ({ result: null })} />;
}
