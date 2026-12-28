import { describeAccess } from "@sharadox/platform-web-library/access-describe";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformLlmsTextOptions } from "@sharadox/platform-web-library/platform-llms-text/type";

/**
 * The platform's `llms.txt`, generated from the registry for agents: how to call the API (Bearer Access, the paths,
 * the answers, paging), where the OpenAPI document is, and every operation under its object with its method and
 * path, the access alternatives that allow it and what it does.
 *
 * @example
 * const text = createPlatformLlmsText(registry, { title: "Example Workshop Platform", summary: "Jobs and tasks." });
 */
export function createPlatformLlmsText(registry: PlatformRegistry, options: PlatformLlmsTextOptions): string {
  const address = options.serverAddress ?? "";
  const objects = new Map<string, string[]>();
  for (const operation of registry.operations) {
    const object = operation.path.split("/")[2]!;
    const access = operation.link ? "the email's link, no Access" : operation.access.map(describeAccess).join(" or ");
    const prices = operation.prices ? " Prices are null without price:read." : "";
    const line = `- \`${operation.name}\`: ${operation.methods.join("/")} \`${operation.path}\` (${access}). ${operation.description}${prices}`;
    objects.set(object, [...(objects.get(object) ?? []), line]);
  }
  return [
    `# ${options.title}`,
    "",
    `> ${options.summary}`,
    "",
    "## Calling the API",
    "",
    "- Every operation is `POST /api/<object>/<verb>` with a JSON body (reads and lists also `GET`, the input's fields in the query).",
    "- Authenticate with `Authorization: Bearer <token>`: an artificial-intelligence or Application Access of the platform, made in Account Settings, optionally limited to some ways of its Actions.",
    '- Answers: `{ "result": … }`, or `{ "refused": "<identifier>" }` with 400 (input), 401 (no Access), 403 (not allowed: the reason), 404 (no such operation), 409 (the thing refuses: its reason) or 429 (wait `retry-after` seconds).',
    "- Lists are paged: `{ items, nextCursor }`; send `cursor` for the next page and `limit` (at most 100).",
    "- Access: each operation names the Actions and ways that allow it, any one being enough; `(own)` only for the caller's own Parties' things, `(assigned)` only for the tasks they work on, `(party-role)` only for Parties of that role.",
    `- The OpenAPI document: ${address}/openapi.json`,
    "",
    ...[...objects].flatMap(([object, lines]) => [`## ${object}`, "", ...lines, ""]),
  ].join("\n");
}
