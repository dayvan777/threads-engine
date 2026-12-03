import "server-only";
import { cache } from "react";
import { appDeps } from "@/server/deps";
import { getPublicScan } from "@/server/scans/service";

/** One DB read per request, shared by layout, page, metadata and OG image. */
export const loadPublicScan = cache((slug: string) =>
  /^[A-Za-z0-9_-]{10}$/.test(slug) ? getPublicScan(appDeps().store, slug) : Promise.resolve(null),
);
