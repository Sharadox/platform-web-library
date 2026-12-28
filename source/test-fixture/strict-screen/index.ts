import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { JobReadRefusal } from "@sharadox/platform-web-library/job-read";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** A server for building the registry: nothing here reaches the database. */
const SERVER = {
  database: {},
  account: {},
  configuration: EXAMPLE_PLATFORM_CONFIGURATION,
  files: { fileStorage: createMemoryFileStorage(), branch: "development" },
  invoicingProvider: createMemoryInvoicingProvider(),
  siteAddress: "https://platform.example.com",
} as unknown as PlatformServer;

let registry: ReturnType<typeof createPlatformRegistry> | undefined;

/** A screen that refuses, as the server's registry would, every read the account's ways can't reach. */
export type StrictScreen = PlatformScreen & {
  /** Every refused read's name, in order: a page that asks only what it may leaves it empty. */
  refusals: string[];
};

/**
 * The screen, refusing every read whose operation none of the account's ways reaches (each access alternative's
 * Action and way, as `screen.may` answers; scopes aren't checked): what the registry would refuse on the server is
 * refused here too, and recorded in `refusals`; its `mayRead` answers the same, as the server's screen does.
 *
 * @example
 * const screen = strictScreen(createRoleScreen("client"));
 * render(<HomePage screen={screen} … />); // then expect(screen.refusals).toEqual([])
 */
export function strictScreen(screen: PlatformScreen): StrictScreen {
  registry ??= createPlatformRegistry(SERVER);
  const refusals: string[] = [];
  const known = registry;
  const mayRead = async (name: string) => {
    const access = known.byName.get(name)?.access;
    return (
      access !== undefined &&
      (access.length === 0 ||
        (await Promise.all(access.map(({ action, way }) => screen.may(action, way)))).some(Boolean))
    );
  };
  return {
    ...screen,
    refusals,
    mayRead,
    read: async <Result>(name: string, input?: unknown) => {
      if (!(await mayRead(name))) {
        refusals.push(name);
        throw new JobReadRefusal(name, "authorization");
      }
      return screen.read<Result>(name, input);
    },
  };
}
