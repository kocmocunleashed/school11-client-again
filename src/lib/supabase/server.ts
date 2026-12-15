import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { assertSupabasePublicEnv, env } from "../env";
import { publicCacheTag, type PublicResource } from "../public-cache";
import { fetchPublicContent } from "../public-fetch";

/** Admin and private application lookups use a separate, uncached client. */
export function createClient(resource: PublicResource) {
  assertSupabasePublicEnv();
  return createSupabaseClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: {
      // Supabase types its adapter as typeof fetch, including Bun's preconnect.
      fetch: ((input, init) => typeof input === "string" && init?.method === "GET" && !init.signal
        ? fetchPublicContent(input, init, publicCacheTag(resource))
        : fetch(input, init)) as typeof fetch,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
