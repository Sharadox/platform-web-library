import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import type { PlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory/type";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** Reads through an operation of the registry: its result, or a rejection (`PlatformScreenRefusal`) when refused. */
export type PlatformRead = <Result = unknown>(name: string, input?: unknown) => Promise<Result>;

/**
 * Everything a page body needs, on the server: the reader's language, reads through the registry with the session's
 * Access (each a Promise the page hands its sections, read inside their own `Suspense`), the site's one server
 * action for changes, the configuration's words in the locale, and whether the account may do a way (to show what
 * it can't do as disabled; the server still refuses).
 */
export interface PlatformScreen {
  locale: PlatformLocale;
  read: PlatformRead;
  perform: PlatformPerform;
  /** The configuration's identifier words in the locale (`platform.task_type.upholstery` → "Upholstery"). */
  words: IdentifierWords;
  /** The configuration's identifier words in every locale, by locale (a lead's requests named whatever language wrote them). */
  allWords?: Readonly<Record<string, IdentifierWords>>;
  may: (action: string, way: Way) => Promise<boolean>;
  /**
   * Whether the account may read through an operation: any of its access alternatives in the registry is one of the
   * account's ways (its scopes aside: they narrow what it answers). A page asks only what this allows (a refused read
   * sent with the page is an error the browser gets and the server logs on every visit), through `readReached`; a
   * screen without it (a fixture's) reads everything.
   */
  mayRead?: (name: string) => Promise<boolean>;
  /**
   * Whether the account is linked to a Party that is a client (its own, or a company it speaks for): only then does a
   * staff member's home show a client's sections, whatever their Roles let them read of their own work.
   */
  linkedClient: () => Promise<boolean>;
  /** How document numbers are written (`writeDocumentNumber`): the configuration's `quotation.numbering.style`, `name` unless told. */
  numberingStyle?: NumberingStyle;
}

/** What a screen is made from: the server, the registry, the session's Access and the site's server action. */
export interface PlatformScreenInput {
  server: PlatformServer;
  registry: PlatformRegistry;
  access: Access | null;
  locale: PlatformLocale;
  /** The site's `"use server"` action calling `performPlatformOperation` with the session's Access. */
  perform: PlatformPerform;
  /** The request's memory, when another part of the page (its menu) shares it; else the screen makes its own. */
  memory?: PlatformCallMemory;
}
