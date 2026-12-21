/** What the OpenAPI document says of the API besides its operations. */
export interface PlatformOpenApiOptions {
  /** The API's title (`"Example Workshop Platform"`). */
  title: string;
  /** The document's version (the package's or the site's). */
  version: string;
  /** What the API is for, in a sentence or two. */
  description?: string;
  /** The platform's own address on this branch (`https://platform.example.com`). */
  serverAddress?: string;
}
