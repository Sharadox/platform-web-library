/** The longest code a label or a person types. */
const MAXIMUM_LENGTH = 40;

/**
 * The code a scan or a typed text gives: a label's address (`https://<site>/s/<code>`, what item and storage
 * location labels carry) gives its code, anything else is the code as typed (trimmed; the operations read it
 * whatever its case, spaces or hyphens). Null for nothing, another address, or text far too long to be a code.
 *
 * @example
 * readScanCode("https://platform.example.com/s/7K3MQXZ9"); // "7K3MQXZ9"
 * readScanCode(" 7k3m-qxz9 "); // "7k3m-qxz9"
 */
export function readScanCode(text: string): string | null {
  const given = text.trim();
  if (/^https?:\/\//i.test(given)) {
    const code = /^\/s\/([^/]+)\/?$/.exec(new URL(given).pathname)?.[1];
    return code ? decodeURIComponent(code) : null;
  }
  return given && given.length <= MAXIMUM_LENGTH ? given : null;
}
