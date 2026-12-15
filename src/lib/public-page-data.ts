import type { NewsListing, PublicSiteData } from "./public-data";
import type { SiteCopy } from "./site-copy";
import type { HallRecord, NewsArticle } from "@/types/database";
import { compareHallRecords } from "./hall-highlights";

export const publicPages = ["home", "about", "courses", "achievements", "news", "apply"] as const;
export type PublicPage = typeof publicPages[number];
export type NewsSummary = ReturnType<typeof newsSummary>;
export type HallProfile = Pick<HallRecord, "id" | "name" | "scope" | "photo" | "medals">;
export type PublicPageData = Omit<PublicSiteData, "news" | "hallOfFame"> & {
  page: PublicPage;
  news: NewsSummary[];
  hallOfFame: HallProfile[];
};
export function isPublicPage(value: string): value is PublicPage {
  return (publicPages as readonly string[]).includes(value);
}
function without<T extends object, K extends keyof T>(record: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...record };
  for (const key of keys) delete copy[key];
  return copy;
}
function newsSummary(article: NewsListing & Partial<NewsArticle>) {
  return without(article, "body_mn", "body_en", "title_en", "excerpt_en", "author_photo", "is_published", "view_count");
}

/** Also strip full article fields from local previews and legacy snapshots. */
export function publicPageData(data: PublicSiteData<NewsListing>, page: PublicPage): PublicPageData {
  const settings = without(data.settings, "site_copy", "logo_url");
  const copyKeys: (keyof SiteCopy)[] = page === "home"
    ? ["intro_title", "intro_description", "join_title"]
    : page === "about"
      ? ["about_title", "about_description", "principal_name", "principal_message", "story_title", "story_description", "vision", "mission"]
      : [];
  const copy = data.settings.site_copy;
  const scopedSettings = copy && copyKeys.length
    ? { ...settings, site_copy: Object.fromEntries(copyKeys.filter(key => typeof copy[key] === "string").map(key => [key, copy[key]])) }
    : settings;
  const projected: PublicPageData = {
    page, preview: data.preview,
    settings: scopedSettings,
    news: [], teachers: [], achievements: [], courses: [], hallOfFame: [],
  };
  switch (page) {
    case "home":
      projected.news = data.news.slice(0, 3).map(newsSummary);
      projected.landingTimeline = data.landingTimeline;
      projected.podcasts = data.podcasts;
      break;
    case "about":
      projected.teachers = data.teachers.filter(item => /захирал|менежер|нийгмийн ажилтан|эрхлэгч/i.test(item.subject_mn));
      projected.achievements = data.achievements.map(year => without(year, "achievements"));
      break;
    case "courses":
      projected.courses = data.courses;
      projected.events = data.events;
      break;
    case "achievements":
      projected.achievements = data.achievements;
      // Preserve CMS ordering before omitting publishing and source metadata.
      projected.hallOfFame = data.hallOfFame.toSorted(compareHallRecords)
        .map(({ id, name, scope, photo, medals }) => ({ id, name, scope, photo, medals }));
      break;
    case "news":
      projected.news = data.news.map(newsSummary);
      break;
  }
  return projected;
}
