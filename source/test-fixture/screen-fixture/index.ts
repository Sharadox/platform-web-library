import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What a fixture's screen answers: each operation's result, or a function of its input. */
export type FixtureResults = Readonly<Record<string, unknown | ((input: unknown) => unknown)>>;

export interface FixtureScreenInput {
  locale?: PlatformLocale;
  /** Each read operation's result by name; a read of any other is refused, so a missing fixture shows. */
  results?: FixtureResults;
  words?: IdentifierWords;
  /** The configuration's words in every locale. */
  allWords?: Readonly<Record<string, IdentifierWords>>;
  /** The ways the account may not do (`job:create`); every other is allowed. */
  denied?: readonly string[];
  /** Whether the account is linked to a client Party (`PlatformScreen.linkedClient`); not unless told. */
  linkedClient?: boolean;
}

/**
 * A `PlatformScreen` for fixtures and screens' unit tests: reads answer the given results at once, every change is
 * done after a moment (so a loader shows), and `may` allows all but `denied`.
 *
 * @example
 * const screen = createFixtureScreen({ results: { "job-list": { items: [], nextCursor: null } } });
 */
export function createFixtureScreen({
  locale = "en",
  results = {},
  words = {},
  allWords,
  denied = [],
  linkedClient = false,
}: FixtureScreenInput = {}): PlatformScreen {
  return {
    locale,
    words,
    ...(allWords ? { allWords } : {}),
    read: async <Result>(name: string, input: unknown = {}) => {
      if (!Object.hasOwn(results, name)) throw new Error(`${name}: no fixture result`);
      const result = results[name];
      return (typeof result === "function" ? (result as (input: unknown) => unknown)(input) : result) as Result;
    },
    perform: async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { result: null };
    },
    may: async (action, way) => !denied.includes(`${action}:${way}`),
    linkedClient: async () => linkedClient,
  };
}
