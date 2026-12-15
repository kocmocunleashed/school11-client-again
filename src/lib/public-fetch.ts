import { PUBLIC_CONTENT_CACHE_SECONDS } from "./public-cache";

type PendingRead = { tag: string; controller: AbortController; response: Promise<Response> };

// Next's Data Cache is shared, but its fetch lock is per request. The page and
// API bundles on one worker can share an in-flight anonymous GET. Never keep
// completed requests here or use this adapter with the service-role client.
const worker = globalThis as typeof globalThis & { school11PublicReads?: Map<string, PendingRead> };
const pending = worker.school11PublicReads ??= new Map<string, PendingRead>();

export function cancelPublicReads(tag: string) {
  for (const [key, read] of pending) {
    if (read.tag !== tag) continue;
    pending.delete(key);
    read.controller.abort();
  }
}

export function fetchPublicContent(url: string, init: RequestInit, tag: string): Promise<Response> {
  const key = JSON.stringify([tag, url, [...new Headers(init.headers)]]);
  const current = pending.get(key);
  if (current) return current.response.then(response => response.clone());

  const controller = new AbortController();
  const response = fetch(url, {
    ...init,
    signal: controller.signal,
    cache: "force-cache",
    next: { revalidate: PUBLIC_CONTENT_CACHE_SECONDS, tags: [tag] },
  }).catch(error => {
    // An edit superseded this read. Retry against the updated collection so
    // the pre-edit response cannot refill the newly invalidated cache.
    if (controller.signal.aborted) return fetchPublicContent(url, init, tag);
    throw error;
  });
  pending.set(key, { tag, controller, response });
  return response.finally(() => {
    if (pending.get(key)?.controller === controller) pending.delete(key);
  });
}
