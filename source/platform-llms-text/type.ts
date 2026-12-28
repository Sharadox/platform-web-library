/** What `llms.txt` says of the platform besides its operations. */
export interface PlatformLlmsTextOptions {
  /** The platform's name (`"Example Workshop Platform"`). */
  title: string;
  /** What it is for, in a sentence or two. */
  summary: string;
  /** The platform's own address on this branch (`https://platform.example.com`), for its OpenAPI document's. */
  serverAddress?: string;
}
