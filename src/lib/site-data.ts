import "server-only";
import { cache } from "react";
import { fallbackAchievements, fallbackCourses, fallbackNews, fallbackSettings, fallbackTeachers } from "./content";
import { hallSeed } from "./hall-seed";
import { fallbackLandingTimeline, landingTimelineResult } from "./landing-timeline-data";
import { hallDataResult } from "./hall-data-result";
import { podcastResult } from "./podcast-data";
import { hasSupabasePublicEnv } from "./env";
import { getAchievementYears } from "./data/achievements";
import { getCourseSections } from "./data/courses";
import { getPublishedArticle, getPublishedNews } from "./data/news";
import { getSchoolSettings } from "./data/settings";
import { getAllTeachers } from "./data/teachers";
import { createClient } from "./supabase/server";
import { publishableData } from "./public-data";
import { publicPageData, type PublicPage } from "./public-page-data";
import { hallPublicSelect } from "./data/public-selects";

async function getHallOfFame() {
  return hallDataResult(await createClient("hallOfFame").from("hall_of_fame")
    .select(hallPublicSelect).eq("is_published", true).order("display_order"));
}

async function getCalendarEvents() {
  const { data, error } = await createClient("events").from("calendar_events")
    .select("id,title_mn,description_mn,event_type,start_date,end_date,start_time,end_time,location_mn,color,is_all_day,is_public")
    .eq("is_public", true).order("start_date");
  if (error) throw error;
  return data || [];
}

async function getLandingTimeline() {
  const result = await createClient("landingTimeline").from("landing_timeline_entries")
    .select("id,year,highlight_mn,description_mn,image_url,is_milestone,is_published,display_order")
    .eq("is_published", true).order("year");
  return landingTimelineResult(result).entries;
}

async function getPodcasts() {
  const result = await createClient("podcasts").from("podcasts")
    .select("id,title_mn,channel_name,youtube_url,thumbnail_url,channel_logo_url,is_published,display_order")
    .eq("is_published", true).order("display_order");
  return podcastResult(result).entries;
}

// Only the legacy endpoint needs every collection. Fetch a page's independent
// reads in parallel, and share the individual successful reads across routes.
async function loadSiteData(page?: PublicPage) {
  if (!hasSupabasePublicEnv()) {
    return publishableData({
      news: fallbackNews, teachers: fallbackTeachers, settings: fallbackSettings, achievements: fallbackAchievements,
      courses: fallbackCourses, hallOfFame: hallSeed, landingTimeline: fallbackLandingTimeline, preview: true,
    });
  }

  const all = page === undefined;
  const [settings, news, teachers, achievements, courses, hallOfFame, events, landingTimeline, podcasts] = await Promise.all([
    getSchoolSettings(),
    all || page === "home" || page === "news" ? getPublishedNews(all) : [],
    all || page === "about" ? getAllTeachers() : [],
    all || page === "about" || page === "achievements" ? getAchievementYears() : [],
    all || page === "courses" ? getCourseSections() : [],
    all || page === "achievements" ? getHallOfFame() : [],
    all || page === "courses" ? getCalendarEvents() : [],
    all || page === "home" ? getLandingTimeline() : [],
    all || page === "home" ? getPodcasts() : [],
  ]);
  return publishableData({
    settings, news, teachers, achievements, courses, hallOfFame, events, landingTimeline, podcasts, preview: false,
  });
}

export const getSiteData = () => loadSiteData();

export const getPageData = cache(async (page: PublicPage) => publicPageData(await loadSiteData(page), page));

export async function getNewsArticle(id: string) {
  if (!hasSupabasePublicEnv()) return fallbackNews.find(item => item.id === id && item.is_published);
  return getPublishedArticle(id);
}
