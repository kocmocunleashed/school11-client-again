import { expect, test } from "bun:test";
import { createMockAdminDatabase } from "../src/lib/admin/mock-database";
import { mockPublicData } from "../src/lib/public-data";
import { isPublicPage, publicPageData, publicPages } from "../src/lib/public-page-data";

const data = mockPublicData(createMockAdminDatabase());

test("admissions sends settings without unrelated collections, article bodies or page copy", () => {
  const apply = publicPageData(data, "apply");
  expect(apply.settings.school_name_mn).toBe(data.settings.school_name_mn);
  expect(apply.settings.application_guide_url).toBe(data.settings.application_guide_url);
  expect(apply.settings).not.toHaveProperty("site_copy");
  for (const collection of [apply.news, apply.teachers, apply.courses, apply.achievements, apply.hallOfFame]) expect(collection).toEqual([]);
  expect(JSON.stringify(apply)).not.toContain(data.hallOfFame[0]!.name);
  expect(JSON.stringify(apply).length).toBeLessThan(JSON.stringify(data).length / 10);
});

test("news summaries preserve filters and attribution but never serialize article bodies", () => {
  const news = publicPageData(data, "news");
  expect(news.news.length).toBe(data.news.length);
  expect(news.news[0]!.category).toEqual(data.news[0]!.category);
  expect(news.news[0]!.tags).toEqual(data.news[0]!.tags);
  expect(news.news[0]!.author_name).toBe(data.news[0]!.author_name);
  for (const item of news.news) {
    expect(item).not.toHaveProperty("body_mn");
    expect(item).not.toHaveProperty("body_en");
    expect(item).not.toHaveProperty("author_photo");
    expect(item).not.toHaveProperty("view_count");
  }
  expect(data.news[0]).toHaveProperty("body_mn");
});

test("home sends only displayed news, history, podcasts and current copy", () => {
  const home = publicPageData({
    ...data,
    news: [...data.news, ...data.news],
    settings: { ...data.settings, logo_url: "old.png", site_copy: { ...data.settings.site_copy, hero_line_1: "Legacy", join_title: "Old banner" } },
  }, "home");
  expect(home.hallOfFame).toEqual([]);
  expect(home.courses).toEqual([]);
  expect(home).not.toHaveProperty("courseCounts");
  expect(home.landingTimeline).toEqual(data.landingTimeline);
  expect(home.podcasts).toEqual(data.podcasts);
  expect(home.settings.site_copy?.intro_title).toBe(data.settings.site_copy?.intro_title);
  expect(home.settings.site_copy).not.toHaveProperty("hero_line_1");
  expect(home.settings.site_copy).not.toHaveProperty("join_title");
  expect(home.settings).not.toHaveProperty("logo_url");
  expect(home.settings.site_copy).not.toHaveProperty("principal_message");
  expect(home.news.map(item => item.id)).toEqual(data.news.slice(0, 3).map(item => item.id));
});

test("route projections retain the collections their interfaces use", () => {
  const about = publicPageData(data, "about");
  expect(about.achievements[0]).not.toHaveProperty("achievements");
  expect(about.achievements[0]!.description_mn).toBe(data.achievements[0]!.description_mn);
  expect(about.settings.site_copy?.principal_message).toBe(data.settings.site_copy?.principal_message);
  expect(about.settings.site_copy).not.toHaveProperty("hero_line_1");
  const courses = publicPageData(data, "courses");
  expect(courses.courses).toEqual(data.courses);
  expect(courses.events).toEqual(data.events);
  const achievements = publicPageData(data, "achievements");
  expect(achievements.achievements).toEqual(data.achievements);
  expect(achievements.hallOfFame).toEqual(data.hallOfFame.map(({ id, name, scope, photo, medals }) =>
    ({ id, name, scope, photo, medals })));
  expect(achievements.news).toEqual([]);
});

test("the archive applies editorial order and medal-year tie breaks before trimming each profile", () => {
  const records = [2010, 2009, 2026].map((year, index) => ({
    ...data.hallOfFame[index]!,
    display_order: index === 1 ? 0 : 1,
    medals: [{ year: String(year), competition: "IMO", medal: "Алт" }],
  }));
  const archive = publicPageData({ ...data, hallOfFame: records }, "achievements").hallOfFame;
  expect(archive.map(item => item.medals[0]!.year)).toEqual(["2009", "2026", "2010"]);
  expect(archive[0]).not.toHaveProperty("source_url");
  expect(archive[0]).not.toHaveProperty("is_published");
  expect(records[0]!.medals[0]!.year).toBe("2010");
  expect(records[0]).toHaveProperty("source_url");
});

test("only supported public pages are accepted and projections never leak applications", () => {
  for (const page of publicPages) {
    expect(isPublicPage(page)).toBe(true);
    const encoded = JSON.stringify(publicPageData(data, page));
    expect(encoded).not.toContain("SCH11001");
    expect(encoded).not.toContain("student_name");
  }
  expect(isPublicPage("admin")).toBe(false);
  expect(isPublicPage("__proto__")).toBe(false);
});
