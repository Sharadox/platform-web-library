import type { Access } from "@sharadox/account-web-library/access-read/type";
import { firstPlatformArea } from "@sharadox/platform-web-library/platform-area";
import { readPlatformAreaKeys } from "@sharadox/platform-web-library/platform-area-read";
import type { HomeDestinationOptions } from "@sharadox/platform-web-library/home-destination-read/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * Where the platform's home (`/<locale>`) sends an account, for the site's route to redirect to (307): signed out,
 * nowhere (null: the welcome page with Sign In stays); signed in, its first area (`firstPlatformArea`: the feed for
 * staff, Your Work for a client), among the areas the site has pages for when given; a signed-in account with no
 * area yet (a client whose account isn't linked to their Party) goes to Your Work, which says how it gets linked.
 * A signed-in account never sees the signed-out page.
 *
 * @example
 * // src/app/[locale]/(platform)/page.tsx
 * const destination = await readHomeDestination(server, access, { locale, areas: BUILT_AREAS });
 * if (destination) redirect(destination);
 * return <PlatformWelcomePage locale={locale} signInHref={signInAddress(locale, `/${locale}`)} />;
 */
export async function readHomeDestination(
  server: PlatformServer,
  access: Access | null,
  { locale, areas }: HomeDestinationOptions,
): Promise<string | null> {
  if (!access) return null;
  const built = areas ? new Set(areas) : undefined;
  const allowed = (await readPlatformAreaKeys(server, access)).filter((key) => !built || built.has(key));
  return firstPlatformArea({ locale, allowed }) ?? `/${locale}/work`;
}
