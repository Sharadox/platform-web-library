import { sql } from "kysely";
import { writeDateTexts } from "@sharadox/platform-web-library/date-text-write";
import { readAccount } from "@sharadox/account-web-library/account-read";
import { accountRoles } from "@sharadox/account-web-library/account-role";
import { readVerifiedEmails } from "@sharadox/account-web-library/verified-email-read";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import { createOperationContext } from "@sharadox/work-web-library/operation-context";
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { askPlatformWay } from "@sharadox/platform-web-library/platform-way-ask";
import { asPlatformActor } from "@sharadox/platform-web-library/platform-actor";
import { deliverPlatformMessages } from "@sharadox/platform-web-library/platform-message-deliver";
import { redactPrices } from "@sharadox/platform-web-library/price-redact";
import type { PlatformAccess, PlatformCaller } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformAnswer, PlatformCall } from "@sharadox/platform-web-library/platform-operation-run/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformCallerRead, PlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory/type";

/** The Actions of a caller's own things: their output keeps its prices, which are the caller's own. */
const OWN_ACTIONS = new Set(["own-work", "own-referral"]);

/** Whether an output is a file (a CSV export's `{ fileName, contentType, text }`). */
const isFile = (value: unknown) =>
  typeof value === "object" && value !== null && typeof (value as { contentType?: unknown }).contentType === "string";

/** Who calls, from the account system: their Roles in the platform, and the person a proof copies. */
async function askCaller(server: PlatformServer, access: Access): Promise<PlatformCallerRead> {
  return onAccountPath(server.database, async (database) => {
    const application = await database
      .selectFrom("application")
      .select("id")
      .where(sql<boolean>`lower(identifier) = lower(${server.configuration.application.identifier})`)
      .executeTakeFirstOrThrow();
    const [roles, account, emails] = await Promise.all([
      accountRoles(database, { accountId: access.accountId, applicationId: application.id }),
      readAccount(database, { keyring: server.account.keyring, accountId: access.accountId }),
      readVerifiedEmails(database, server.account.keyring, access.accountId),
    ]);
    const caller: PlatformCaller = { accountId: access.accountId, roleIds: roles.map((role) => role.id) };
    const email = emails[0];
    // An Access is always an account's; a person without an Email can't give a proof (`caller-missing`).
    const person = email ? { name: account!.name, identifier: account!.identifier, email } : null;
    return { caller, person, applicationId: application.id };
  });
}

/** Who calls, asked once per memory (a page's reads share it). */
function readCaller(server: PlatformServer, access: Access, memory: PlatformCallMemory | undefined) {
  if (!memory) return askCaller(server, access);
  memory.caller ??= askCaller(server, access);
  return memory.caller;
}

/** A refusal the domain libraries throw (`WorkRefusal`, `StockRefusal`…, and a wrong page's `PageInputError`). */
function refusalOf(error: unknown): PlatformAnswer | undefined {
  if (!(error instanceof Error) || typeof (error as { reason?: unknown }).reason !== "string") return undefined;
  const { reason, detail, conflicts } = error as Error & { reason: string; detail?: unknown; conflicts?: unknown };
  if (error.name === "PageInputError") return { status: 400, refused: reason };
  if (!error.name.endsWith("Refusal")) return undefined;
  const extra = detail ?? conflicts;
  const empty = extra === undefined || (typeof extra === "object" && Object.keys(extra as object).length === 0);
  return empty ? { status: 409, refused: reason } : { status: 409, refused: reason, detail: extra };
}

/** Runs an operation, answering what it returns, or the refusal it throws (anything else goes on up). */
async function answerRun(run: () => Promise<unknown>): Promise<PlatformAnswer> {
  try {
    return { status: 200, result: await run() };
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal) return refusal;
    throw error;
  }
}

/**
 * Runs one operation of the registry for a caller, as the API route and server actions do: finds it, parses the
 * input (as JSON would carry it: a `Date` as its ISO text, `writeDateTexts`), tries each access alternative in order (`may` for the platform Action, then its scope, which may narrow the
 * input to the caller's own), fills the trusted context from the Access (the Account, its platform Roles, the
 * person, the address and browser; never from the input), runs it as the caller's Application Account
 * (`asPlatformActor`, so the audit columns name them), and hides prices from a caller without
 * `price:read` (unless the work is the caller's own; a priced file, a CSV export, is refused instead, its prices being in
 * its text). Once the change committed, it sends what the change told
 * (`deliverPlatformMessages`: the emails and Communications its messages wrote to the outbox). A refusal answers its reason and status (`PlatformAnswer`):
 * the first alternative's, `authentication` when a fresh Authentication would do, or `scope` when the Action is
 * allowed but the thing isn't the caller's.
 *
 * @example
 * const answer = await runPlatformOperation({ server, registry, access, name: "job-read", input: { jobId } });
 * if (answer.status === 200) show(answer.result);
 */
export async function runPlatformOperation(call: PlatformCall): Promise<PlatformAnswer> {
  const { server, registry, access } = call;
  const operation = registry.byName.get(call.name);
  if (!operation) return { status: 404, refused: "operation" };
  if (!access && !operation.link) return { status: 401, refused: "access" };
  const parsed = operation.input.safeParse(writeDateTexts(call.input));
  if (!parsed.success)
    return {
      status: 400,
      refused: "input",
      detail: parsed.error.issues.map(({ path, message }) => ({ path: path.map(String), message })),
    };
  // An email's link is its own authority: whoever holds it reads or pays that one thing, as a system job would.
  // (Without an Access, only a link operation reached here.)
  if (operation.link || !access) {
    const answered = await answerRun(() =>
      operation.run({ database: server.database, input: parsed.data, context: createOperationContext() }),
    );
    if (answered.status === 200) await deliverPlatformMessages(server);
    return answered;
  }
  const { memory } = call;
  const { caller, person, applicationId } = await readCaller(server, access, memory);
  const reasons: string[] = [];
  let granted: { alternative: PlatformAccess; input: unknown } | undefined;
  for (const alternative of operation.access) {
    const answer = await askPlatformWay(server, access, alternative.action, alternative.way, memory);
    if (!answer.allowed) {
      reasons.push(answer.reason);
      continue;
    }
    const input = alternative.scope ? await alternative.scope.apply(server.database, parsed.data, caller) : parsed.data;
    if (input !== null) {
      granted = { alternative, input };
      break;
    }
    reasons.push("scope");
  }
  if (!granted) {
    const reason = ["authentication", "scope"].find((known) => reasons.includes(known)) ?? reasons[0]!;
    return { status: 403, refused: reason };
  }
  const context: OperationContext = createOperationContext({
    accountId: caller.accountId,
    roleIds: caller.roleIds,
    person,
    ipAddress: call.ipAddress ?? null,
    userAgent: call.userAgent ?? null,
  });
  // Every row it writes records the caller's Application Account in the platform (`created_by`, `last_updated_by`).
  const answered = await answerRun(() =>
    asPlatformActor(server.database, { accountId: caller.accountId, applicationId }, (database) =>
      operation.run({ database, input: granted.input, context }),
    ),
  );
  if (answered.status !== 200) return answered;
  await deliverPlatformMessages(server);
  let { result } = answered;
  if (operation.prices && !OWN_ACTIONS.has(granted.alternative.action)) {
    const prices = await askPlatformWay(server, access, "price", "read", memory);
    if (!prices.allowed) {
      // A file's prices are in its text, which can't be hidden: the file is refused instead.
      if (isFile(result)) return { status: 403, refused: prices.reason };
      result = redactPrices(result);
    }
  }
  return { status: 200, result };
}
