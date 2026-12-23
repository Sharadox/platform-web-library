import { ClientAdd } from "@sharadox/platform-web-library/client-add";

/** The Add button an account that may add parties sees. */
export default function ClientAddFixture() {
  return (
    <ClientAdd
      locale="en"
      roles={Promise.resolve(["client", "supplier", "referrer"] as const)}
      perform={async () => ({ result: null })}
    />
  );
}
