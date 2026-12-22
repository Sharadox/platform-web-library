import type { MaterialLocationProperties } from "@sharadox/platform-web-library/material-location/type";

/** A material as the feed shows it (`MaterialLocation`, without its locale). */
export type FeedMaterial = Omit<MaterialLocationProperties, "locale" | "className">;

/** Each feed task's materials by task id; a task without any is left out. */
export type FeedMaterials = Readonly<Record<string, readonly FeedMaterial[]>>;
