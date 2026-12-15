import { revalidateTag } from "next/cache";
import { cancelPublicReads } from "./public-fetch";
import { isPublicContentResource, publicCacheTag } from "./public-cache";

/** Only call after a successful authenticated database mutation. */
export function refreshPublicContent(response: Response, resource: string): Response {
  if (response.ok && isPublicContentResource(resource)) {
    // These endpoints are Route Handlers, so updateTag (Server Actions only)
    // cannot be used. expire: 0 makes the next read wait for the saved content.
    try {
      const tag = publicCacheTag(resource);
      cancelPublicReads(tag);
      revalidateTag(tag, { expire: 0 });
    } catch (error) {
      // A completed save must not look like a failed save and invite duplicates.
      // The five-minute TTL is the fallback if the cache service is unavailable.
      console.error("Public content cache invalidation failed:", error);
    }
  }
  return response;
}
