import { ClientAdd } from "@sharadox/platform-web-library/client-add";

/** The Add button an account that may add parties sees. */
export default function ClientAddFixture() {
  return <ClientAdd locale="en" allowed={Promise.resolve(true)} perform={async () => ({ result: null })} />;
}
