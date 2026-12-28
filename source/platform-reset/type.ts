/**
 * What resetting the platform's test data came to: done, with how many files went; or refused: `branch-protected`
 * (production, never reset), `file-storage` (an object stayed after deleting it: the files' rows stay, to try again)
 * or `file-kept` (a row of the configuration still needs a file).
 */
export type PlatformReset =
  { reset: true; files: number } | { reset: false; reason: "branch-protected" | "file-storage" | "file-kept" };
