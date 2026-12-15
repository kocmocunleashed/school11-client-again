import { createClient } from "../supabase/server";
import type { NewsArticle } from "../../types/database";
import type { NewsListing } from "../public-data";
import { newsListingSelect, newsPublicSelect } from "./public-selects";

export async function getPublishedNews(full: boolean): Promise<NewsListing[]> {
  const { data, error } = await createClient("news")
    .from("news")
    .select(full ? newsPublicSelect : newsListingSelect)
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(1000)
    .overrideTypes<NewsListing[], { merge: false }>();

  if (error) throw error;
  return data || [];
}

export async function getPublishedArticle(id: string): Promise<NewsArticle | null> {
  // Reuse the index from the feed. Unknown IDs never create per-ID cache entries.
  const index = await getPublishedNews(false);
  if (!index.some(item => item.id === id && item.is_published)) return null;

  const { data, error } = await createClient("news")
    .from("news")
    .select(newsPublicSelect)
    .eq("id", id)
    .eq("is_published", true)
    .limit(1)
    .overrideTypes<NewsArticle[], { merge: false }>();
  if (error) throw error;
  return data?.[0]?.is_published ? data[0] : null;
}
