import { afterAll, afterEach, describe, expect, spyOn, test } from "bun:test";
import * as nextCache from "next/cache";
import { refreshPublicContent } from "../src/lib/revalidate-public-content";
import { PUBLIC_CONTENT_CACHE_SECONDS, publicCacheTag } from "../src/lib/public-cache";

const expire = spyOn(nextCache, "revalidateTag").mockImplementation(() => {});
afterEach(() => expire.mockClear());
afterAll(() => expire.mockRestore());

describe("public cache invalidation", () => {
  test("each save expires only its own collection, including joined content", () => {
    const resources = ["news", "teachers", "years", "achievements", "sections", "courseItems", "settings", "hallOfFame", "events", "landingTimeline", "podcasts"] as const;
    for (const resource of resources) {
      const response = Response.json({ ok: true });
      expect(refreshPublicContent(response, resource)).toBe(response);
      expect(expire).toHaveBeenLastCalledWith(publicCacheTag(resource), { expire: 0 });
    }
    expect(expire).toHaveBeenCalledTimes(resources.length);
    expect(publicCacheTag("years")).toBe(publicCacheTag("achievements"));
    expect(publicCacheTag("sections")).toBe(publicCacheTag("courseItems"));
    expect(new Set(resources.map(publicCacheTag)).size).toBe(9);
    expect(PUBLIC_CONTENT_CACHE_SECONDS).toBe(300);
  });
  test("failed, unauthorized and private mutations never expire public content", () => {
    for (const status of [400, 401, 403, 404, 500]) refreshPublicContent(new Response(null, { status }), "news");
    for (const resource of ["applications", "storage", "unknown", "__proto__"]) refreshPublicContent(Response.json({ ok: true }), resource);
    expect(expire).not.toHaveBeenCalled();
  });
  test("a cache outage does not misreport an already committed save as failed", () => {
    const log = spyOn(console, "error").mockImplementation(() => {});
    expire.mockImplementationOnce(() => { throw new Error("Unavailable"); });
    const response = Response.json({ data: { id: "saved-record" } });
    try {
      expect(refreshPublicContent(response, "news")).toBe(response);
      expect(log).toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
});
