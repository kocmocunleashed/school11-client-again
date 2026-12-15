// Production-mode integration test. All database/auth/storage traffic goes to
// this process's loopback fixture; no deployment or real Supabase writes occur.
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createMockAdminDatabase } from "../src/lib/admin/mock-database";

const seed = createMockAdminDatabase();
type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = {
  news: seed.news as unknown as Row[], teachers: seed.teachers as unknown as Row[],
  school_settings: [seed.settings as unknown as Row], achievement_years: seed.years as unknown as Row[],
  achievements: seed.achievements, course_sections: seed.sections as unknown as Row[],
  course_items: seed.courseItems as unknown as Row[], hall_of_fame: seed.hallOfFame as unknown as Row[],
  news_categories: seed.categories as unknown as Row[], achievement_categories: seed.achievementCategories as unknown as Row[],
  calendar_events: seed.events as unknown as Row[], landing_timeline_entries: seed.landingTimeline as unknown as Row[],
  podcasts: seed.podcasts as unknown as Row[],
  application_results: [], rate_limits: [], admin_audit_logs: [],
};
const archiveStories = Array.from({ length: 24 }, (_, index) => ({
  ...seed.news[0], id: randomUUID(), title_mn: `Earlier story ${index}`,
  published_at: new Date(Date.UTC(2020, 0, index + 1)).toISOString(), is_published: true, is_featured: false,
}));
tables.news.push(...archiveStories);
// Older settings can still contain retired homepage copy and a logo.
Object.assign(tables.school_settings[0], {
  id: randomUUID(),
  logo_url: "https://school.example/retired-logo.png",
  application_guide_url: "https://school.example/admissions.pdf",
  site_copy: { hero_line_1: "Retired homepage slogan", join_title: "Retired admissions banner" },
});
const publicTables = [
  "news", "teachers", "school_settings", "achievement_years", "course_sections", "hall_of_fame",
  "calendar_events", "landing_timeline_entries", "podcasts",
] as const;
const publicQueries: Array<{ table: string; params: URLSearchParams }> = [];
const adminQueries: string[] = [];
function readsSince(start: number) {
  return publicQueries.slice(start).map(query => query.table).sort();
}
let failingTable = "";
let hallMissing = false;
let rejectWrites = false;
let delaySettings: (() => Promise<void>) | undefined;
const uploads: Array<{ path: string; cacheControl: string | null }> = [];
const fixture = Bun.serve({ hostname: "127.0.0.1", port: 0, async fetch(request) {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/storage/v1/object/")) {
    const form = await request.formData();
    uploads.push({ path: url.pathname, cacheControl: String(form.get("cacheControl")) });
    return Response.json({ Key: url.pathname.replace("/storage/v1/object/", ""), Id: randomUUID() });
  }
  if (url.pathname.includes("/rpc/check_rate_limit")) return Response.json({ limited: false });
  const table = url.pathname.split("/").at(-1)!;
  const rows = tables[table];
  if (!rows) return Response.json({ message: `Unknown test table ${table}` }, { status: 404 });
  const publicRequest = request.headers.get("apikey") === "test-public-key";
  if (request.method === "GET" && !publicRequest) adminQueries.push(table);
  if (request.method === "GET" && publicRequest) {
    publicQueries.push({ table, params: url.searchParams });
    if (table === failingTable) return Response.json({ code: "XX000", message: "Simulated database outage" }, { status: 500 });
    if (table === "hall_of_fame" && hallMissing) return Response.json({ code: "PGRST205", message: "hall_of_fame missing" }, { status: 404 });
  }
  const matches = (row: Row) => [...url.searchParams].every(([key, value]) => !value.startsWith("eq.") || key.includes(".") || String(row[key]) === value.slice(3));
  let result: Row[];
  if (request.method === "GET") {
    result = rows.filter(matches).map(row => ({ ...row }));
    if (publicRequest && table === "school_settings" && delaySettings) {
      const delay = delaySettings;
      delaySettings = undefined;
      await delay();
    }
    if (table === "news" && publicRequest && !url.searchParams.get("select")?.includes("body_mn")) {
      for (const row of result) {
        for (const key of ["body_mn", "body_en", "title_en", "excerpt_en", "author_photo", "view_count"]) delete row[key];
      }
    }
    if (table === "achievement_years") result = result.map(row => ({ ...row, achievements: tables.achievements.filter(item => item.year_id === row.id && (!publicRequest || item.is_published !== false)) }));
    if (table === "course_sections") result = result.map(row => ({ ...row, items: tables.course_items.filter(item => item.section_id === row.id && (!publicRequest || item.is_active !== false)) }));
  } else {
    if (rejectWrites && table === "news") return Response.json({ message: "Simulated write rejection" }, { status: 400 });
    if (request.method === "DELETE") {
      result = rows.filter(matches);
      tables[table] = rows.filter(row => !matches(row));
    } else {
      const body = await request.json() as Row;
      if (request.method === "PATCH") {
        result = rows.filter(matches);
        result.forEach(row => Object.assign(row, body));
      } else {
        result = [{ id: randomUUID(), ...body }];
        rows.push(...result);
      }
    }
  }
  if (url.searchParams.has("limit")) result = result.slice(0, Number(url.searchParams.get("limit")));
  if (request.headers.get("accept")?.includes("vnd.pgrst.object")) {
    if (!result[0]) return Response.json({ code: "PGRST116", message: "No row" }, { status: 406 });
    return Response.json(result[0]);
  }
  return Response.json(result);
} });

const reservation = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response() });
const port = reservation.port!;
reservation.stop(true);
// Next normalizes local Route Handler URLs to localhost for origin checks.
const origin = `http://localhost:${port}`;
const secret = "local-cache-test-session-secret-00000000";
const payload = Buffer.from(JSON.stringify({ iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, nonce: randomUUID(), version: "cache-test" })).toString("base64url");
const cookie = `school11_admin=${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`;
const app = Bun.spawn(["node", "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  env: { ...process.env, NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: String(fixture.url).replace(/\/$/, ""),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-public-key", NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-public-key",
    SUPABASE_SECRET_KEY: "test-service-key", SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
    ADMIN_SESSION_SECRET: secret, ADMIN_SESSION_VERSION: "cache-test", ADMIN_PASSWORD: "test-password", SITE_URL: origin },
  stdout: "pipe", stderr: "pipe",
});
const stdout = new Response(app.stdout).text();
const stderr = new Response(app.stderr).text();
let checks = 0;
async function request(path: string, init?: RequestInit) {
  return fetch(`${origin}${path}`, { ...init, headers: { origin, cookie, "Content-Type": "application/json", ...init?.headers } });
}
async function snapshot() {
  const response = await request("/api/site-data");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") || "", /no-store/);
  return response.json();
}
async function save(resource: string, body: Row) {
  const response = await request(`/api/admin/save/${resource}`, { method: "POST", body: JSON.stringify(body) });
  const result = await response.json();
  assert.equal(response.status, 200, JSON.stringify(result));
  return result.data as Row;
}
function pass(message: string) { checks++; console.log(`PASS ${message}`); }

try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if ((await request("/api/admin/me")).ok) { ready = true; break; } } catch { /* Starting. */ }
    await Bun.sleep(200);
  }
  assert.ok(ready, "Production server did not start; run bun run build first");
  const page = await request("/");
  assert.equal(page.status, 200);
  const home = await page.text();
  assert.match(home, /<h1[^>]*id="home-title"[^>]*>Нийслэлийн 11-р сургууль<\/h1>/);
  assert.doesNotMatch(home, /Жишээ эшлэлүүд/);
  assert.ok(!/join-section|join-link|Retired admissions banner/.test(home), "The retired admissions section must stay off the homepage");
  assert.match(home, /<header class="site-header">[\s\S]*?href="\/apply"/);
  assert.match(home, /<footer [^>]*>[\s\S]*?href="\/apply"/);
  const hero = home.match(/<section[^>]*aria-labelledby="home-title"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(hero, /<img[^>]*school-anniversary-mark\.webp/);
  const campus = hero.match(/<img[^>]*school-bg\.jpg[^>]*>/)?.[0] ?? "";
  assert.match(campus, /fetchpriority="high"/i);
  assert.doesNotMatch(campus, /loading="lazy"/);
  pass("the initial homepage HTML contains the current mark and a high-priority campus photo");
  assert.deepEqual(readsSince(0), ["landing_timeline_entries", "news", "podcasts", "school_settings"]);
  const listing = publicQueries.find(query => query.table === "news")!.params;
  assert.doesNotMatch(listing.get("select")!, /body_mn|body_en|\*/);
  assert.equal(listing.get("is_published"), "eq.true");
  pass("the homepage queries only its four collections and leaves article bodies in Supabase");

  const pageReads = {
    "/": [],
    "/apply": [],
    "/news": [],
    "/about": ["achievement_years", "teachers"],
    "/courses": ["calendar_events", "course_sections"],
    "/achievements": ["hall_of_fame"],
  };
  for (const [path, expected] of Object.entries(pageReads)) {
    const before = publicQueries.length;
    const response = await request(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.deepEqual(readsSince(before), expected, path);
    assert.match(html, /school-anniversary-mark\.webp/, path);
    assert.doesNotMatch(html, /retired-logo\.png|Retired homepage slogan/, path);
    assert.doesNotMatch(html, /<main class="state-page" aria-busy="true"/, `${path} should open directly on the page content`);
    if (path === "/achievements") {
      const published = seed.hallOfFame.filter(record => record.is_published && record.name.trim());
      const cards = html.match(/<article class="honoree-card"/g)?.length ?? 0;
      assert.ok(cards > 0 && cards < published.length, "Render only the first batch of honorees");
      for (const record of published) assert.ok(html.includes(record.id), "Search must retain every published record");
      pass("the archive renders one batch while keeping all published profiles searchable");
    }
    if (path === "/news") {
      const cards = html.match(/<article class="news-card"/g)?.length ?? 0;
      assert.ok(cards > 0 && cards < archiveStories.length, "Render the first news batch only");
      for (const story of archiveStories) assert.ok(html.includes(story.id), "Filters need all article summaries");
      pass("long news feeds initially render a single batch while retaining all filter results");
    }
    if (path === "/apply") {
      assert.match(html, /<a [^>]*href="https:\/\/school\.example\/admissions\.pdf"/);
      assert.doesNotMatch(html, /<(object|iframe|embed)\b/);
      pass("admissions links the published PDF without loading its viewer on arrival");
    }
  }
  pass("all public pages use the current school mark and ignore retired CMS branding");
  assert.deepEqual(readsSince(0), publicTables.toSorted());
  const warmedReads = publicQueries.length;

  const pageScopes = ["home", "about", "news", "courses", "achievements", "apply"];
  for (const scope of pageScopes) {
    const response = await request(`/api/site-data?page=${scope}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") || "", /no-store/);
    const projected = await response.json();
    assert.equal(projected.page, scope);
    assert.ok(!JSON.stringify(projected).includes('"body_mn"'));
    if (scope === "apply") {
      assert.deepEqual(projected.hallOfFame, []);
      assert.deepEqual(projected.news, []);
      assert.deepEqual(projected.courses, []);
      assert.ok(!projected.settings.site_copy);
    }
  }
  assert.equal((await request("/api/site-data?page=admin")).status, 400);
  assert.equal(publicQueries.length, warmedReads, "Page-scoped refreshes must reuse existing public cache");
  pass("all six page-scoped payloads omit article bodies, preserve page identity and reuse cached data");

  const legacy = await snapshot();
  assert.ok(legacy.news.some((article: Row) => article.body_mn));
  for (let i = 0; i < 10; i++) await snapshot();
  assert.deepEqual(readsSince(warmedReads), ["news"]);
  pass("the legacy full snapshot reuses eight shared queries and caches its full news query");

  const categoryId = randomUUID();
  const news = { title_mn: "Cache test story", category_id: categoryId, author_name: "Test editor", is_published: true, is_featured: true, body_mn: "Complete article body", published_at: new Date().toISOString(), tags: [] };
  const beforePublish = publicQueries.length;
  const created = await save("news", news);
  let current = await snapshot();
  assert.ok(current.news.some((row: Row) => row.id === created.id && row.body_mn === news.body_mn));
  assert.deepEqual(readsSince(beforePublish), ["news"]);
  assert.ok((await (await request("/")).text()).includes(news.title_mn));
  assert.deepEqual(readsSince(beforePublish), ["news", "news"]);
  const detailUrl = `/api/news/${created.id}`;
  const detail = await request(detailUrl);
  assert.equal(detail.status, 200);
  assert.match(detail.headers.get("cache-control") || "", /no-store/);
  assert.equal((await detail.json()).body_mn, news.body_mn);
  const articleQuery = publicQueries.at(-1)!.params;
  assert.equal(articleQuery.get("id"), `eq.${created.id}`);
  assert.equal(articleQuery.get("limit"), "1");
  assert.equal(articleQuery.get("is_published"), "eq.true");
  assert.match(articleQuery.get("select")!, /body_mn/);
  assert.equal((await request(detailUrl)).status, 200);
  assert.equal((await request(`/api/news/${randomUUID()}`)).status, 404);
  for (const path of ["/", "/news", "/apply"]) {
    assert.ok(!(await (await request(path)).text()).includes(news.body_mn), `${path} SSR must omit article bodies`);
  }
  assert.deepEqual(readsSince(beforePublish), ["news", "news", "news"]);
  pass("opening a story queries one published row and repeated or unknown IDs use the warm cache");
  await save("news", { ...news, id: created.id, title_mn: "Edited title", body_mn: "Updated complete article body" });
  assert.equal((await (await request(detailUrl)).json()).body_mn, "Updated complete article body");
  assert.ok((await snapshot()).news.some((row: Row) => row.id === created.id && row.title_mn === "Edited title"));
  assert.ok((await (await request("/news")).text()).includes("Edited title"), "SSR must also show the edit immediately");
  assert.equal((await request(`/api/admin/toggle-news/${created.id}`, { method: "POST", body: JSON.stringify({ is_published: false }) })).status, 200);
  assert.ok(!(await snapshot()).news.some((row: Row) => row.id === created.id));
  assert.equal((await request(detailUrl)).status, 404, "Unpublished bodies must not be readable");
  assert.equal((await request(`/api/admin/toggle-news/${created.id}`, { method: "POST", body: JSON.stringify({ is_published: true }) })).status, 200);
  assert.ok((await snapshot()).news.some((row: Row) => row.id === created.id));
  assert.equal((await request(`/api/admin/delete/news/${created.id}`, { method: "DELETE" })).status, 200);
  assert.ok(!(await snapshot()).news.some((row: Row) => row.id === created.id));
  assert.equal((await request(detailUrl)).status, 404, "Deleted bodies must not be readable");
  assert.equal((await request("/api/news/unknown-article")).status, 404);
  pass("news bodies load on demand, update after edits, stay out of SSR, and disappear after unpublish/delete");
  pass("news create/edit/unpublish/republish/delete are visible on the very next public request");

  const resources: Array<[string, typeof publicTables[number], Row]> = [
    ["teachers", "teachers", { name_mn: "Cache teacher", subject_mn: "Math", is_active: true }],
    ["years", "achievement_years", { year: 2026 }],
    ["achievements", "achievement_years", { year_id: randomUUID(), category_id: categoryId, title_mn: "Cache achievement", is_published: true }],
    ["sections", "course_sections", { slug: "cache-section", title_mn: "Cache section", is_active: true }],
    ["courseItems", "course_sections", { section_id: randomUUID(), title_mn: "Cache course", is_active: true }],
    ["hallOfFame", "hall_of_fame", { name: "Cache medalist", scope: "national", medals: [{ competition: "Math", medal: "Gold", year: "2026" }], is_published: true }],
    ["events", "calendar_events", { title_mn: "Cache event", event_type: "other", start_date: "2026-09-15", color: "#334455", is_all_day: true, is_public: true }],
    ["landingTimeline", "landing_timeline_entries", { year: 2026, highlight_mn: "Cache timeline", is_published: true }],
    ["podcasts", "podcasts", { title_mn: "Cache podcast", channel_name: "School 11", youtube_url: "https://www.youtube.com/watch?v=abcdefghijk", is_published: true }],
    ["settings", "school_settings", { ...tables.school_settings[0], school_name_mn: "Cache test school" }],
  ];
  for (const [resource, table, body] of resources) {
    const before: number = publicQueries.length;
    const row = await save(resource, body);
    current = await snapshot();
    assert.deepEqual(readsSince(before), [table], `${resource} save must expire only ${table}`);
    if (resource === "settings") assert.equal(current.settings.school_name_mn, "Cache test school");
    else {
      assert.equal((await request(`/api/admin/delete/${resource}/${row.id}`, { method: "DELETE" })).status, 200);
      await snapshot();
      assert.deepEqual(readsSince(before), [table, table], `${resource} delete must expire only ${table}`);
    }
  }
  pass("every save and delete expires only the affected collection, including nested content and settings");

  await save("settings", { ...tables.school_settings[0], school_name_mn: "Updated school" });
  const beforeBurst = publicQueries.length;
  delaySettings = () => Bun.sleep(40);
  await Promise.all(Array.from({ length: 6 }, async () => {
    const response = await request("/api/site-data?page=apply");
    assert.equal((await response.json()).settings.school_name_mn, "Updated school");
  }));
  assert.deepEqual(readsSince(beforeBurst), ["school_settings"]);
  pass("simultaneous admissions refreshes share one settings read after an edit");

  // Hold a snapshot of the row taken before an editor saves a second change.
  await save("settings", { ...tables.school_settings[0], school_name_mn: "Earlier name" });
  const captured = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  delaySettings = () => { captured.resolve(); return release.promise; };
  const slow = request("/api/site-data?page=apply");
  await Promise.race([captured.promise, slow.then(() => assert.fail("Expected a fresh settings query"))]);
  try {
    await save("settings", { ...tables.school_settings[0], school_name_mn: "Latest name" });
  } finally {
    release.resolve();
  }
  assert.equal((await (await slow).json()).settings.school_name_mn, "Latest name");
  assert.equal((await snapshot()).settings.school_name_mn, "Latest name");
  pass("a slow read cannot restore pre-edit settings to the cache on the same worker");

  let readsBefore = publicQueries.length;
  const unauthorized = await fetch(`${origin}/api/admin/save/news`, { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(news) });
  assert.equal(unauthorized.status, 401);
  rejectWrites = true;
  assert.equal((await request("/api/admin/save/news", { method: "POST", body: JSON.stringify(news) })).status, 400);
  rejectWrites = false;
  await snapshot(); assert.equal(publicQueries.length, readsBefore);
  const application = await save("applications", { code: "CACHE001", status: "pending", academic_year: "2026-2027", notes: "private-test-note", student_name: "private-test-name" });
  const lookup = () => request("/api/check-application", { method: "POST", body: JSON.stringify({ code: "CACHE001" }) });
  let result = await lookup(); assert.match(result.headers.get("cache-control") || "", /no-store/);
  assert.equal((await result.json()).status, "pending");
  await save("applications", { ...application, status: "accepted" });
  result = await lookup(); assert.equal((await result.json()).status, "accepted");
  const json = JSON.stringify(await snapshot());
  assert.ok(!json.includes("CACHE001") && !json.includes("private-test-note") && !json.includes("private-test-name"));
  assert.equal(publicQueries.length, readsBefore);
  pass("private results stay fresh and excluded; failed/private writes do not expire public data");

  const adminSections: Array<[string, string[], string[]]> = [
    ["dashboard", [], []],
    ["news", ["news", "news_categories"], ["news", "categories"]],
    ["teachers", ["teachers"], ["teachers"]],
    ["calendar", ["calendar_events"], ["events"]],
    ["landing-timeline", ["landing_timeline_entries"], ["landingTimeline", "landingTimelineReady"]],
    ["podcasts", ["podcasts"], ["podcasts", "podcastsReady"]],
    ["achievements", ["achievement_years", "achievement_categories", "achievements"], ["years", "achievementCategories", "achievements"]],
    ["hall-of-fame", ["hall_of_fame"], ["hallOfFame"]],
    ["courses", ["course_sections", "course_items"], ["sections", "courseItems"]],
    ["applications", ["application_results"], ["applications"]],
    ["settings", ["school_settings"], ["settings"]],
  ];
  const adminStart = adminQueries.length;
  assert.equal((await fetch(`${origin}/api/admin/bootstrap?section=applications`)).status, 401);
  assert.equal((await fetch(`${origin}/api/admin/bootstrap?section=dashboard`)).status, 401);
  assert.equal((await request("/api/admin/bootstrap?section=__proto__")).status, 400);
  assert.equal(adminQueries.length, adminStart);
  for (const [section, expected, keys] of adminSections) {
    const before = adminQueries.length;
    const response = await request(`/api/admin/bootstrap?section=${section}`);
    assert.equal(response.status, 200, section);
    assert.match(response.headers.get("cache-control") || "", /no-store/);
    const data = await response.json();
    assert.deepEqual(adminQueries.slice(before).sort(), expected.toSorted(), section);
    assert.deepEqual(Object.keys(data).sort(), keys.toSorted(), section);
    assert.equal(JSON.stringify(data).includes("private-test-name"), section === "applications", section);
  }
  assert.equal(adminQueries.length, adminStart + 14);
  const legacyAdmin = await (await request("/api/admin/bootstrap")).json();
  assert.deepEqual(Object.keys(legacyAdmin).sort(), adminSections.flatMap(([, , fields]) => fields).sort());
  assert.equal(adminQueries.length, adminStart + 28);
  assert.equal(publicQueries.length, readsBefore);
  pass("all 11 admin screens request only their own data, preserve authentication and support older clients");

  // Expire each collection through an authenticated write to the fixture.
  function expire(table: typeof publicTables[number]) {
    if (table === "news") return save("news", { ...news, is_published: false });
    const [resource, , body] = resources.find(([, name]) => name === table)!;
    return save(resource, body);
  }
  for (const table of publicTables) {
    await expire(table); failingTable = table;
    const failure = await request("/api/site-data");
    assert.equal(failure.status, 503, table);
    assert.match(failure.headers.get("cache-control") || "", /no-store/);
    if (table !== "school_settings") assert.equal((await request("/api/site-data?page=apply")).status, 200);
    failingTable = "";
    await snapshot(); readsBefore = publicQueries.length; await snapshot(); assert.equal(publicQueries.length, readsBefore);
  }
  pass("upstream failures return uncached 503, spare unrelated pages and recover immediately");

  await expire("hall_of_fame"); hallMissing = true;
  assert.deepEqual((await snapshot()).hallOfFame, []);
  readsBefore = publicQueries.length; hallMissing = false;
  assert.ok((await snapshot()).hallOfFame.length > 0);
  assert.deepEqual(readsSince(readsBefore), ["hall_of_fame"]);
  pass("missing optional migration remains available without caching its empty fallback");

  await expire("news"); tables.news = [];
  assert.deepEqual((await snapshot()).news, []);
  pass("intentional empty collections stay empty");

  for (const [bucket, file, prefix] of [
    ["news-images", new File(["image-fixture"], "photo.webp", { type: "image/webp" }), "news"],
    ["documents", new File(["%PDF-1.7\nfixture"], "guide.pdf", { type: "application/pdf" }), "documents"],
  ] as const) {
    for (let i = 0; i < 2; i++) {
      const form = new FormData(); form.set("file", file); form.set("prefix", prefix);
      const response = await fetch(`${origin}/api/admin/upload/${bucket}`, { method: "POST", headers: { origin, cookie }, body: form });
      assert.equal(response.status, 200, await response.text());
    }
  }
  assert.equal(uploads[0].cacheControl, "31536000"); assert.equal(uploads[2].cacheControl, "3600");
  assert.notEqual(uploads[0].path, uploads[1].path); assert.notEqual(uploads[2].path, uploads[3].path);
  pass("image/PDF uploads retain valid responses, distinct replacement URLs and correct cache TTLs");
  console.log(`\n${checks} production integration checks passed. No live services were changed.`);
} catch (error) {
  app.kill();
  console.error(await stderr);
  console.error(await stdout);
  throw error;
} finally {
  app.kill(); await app.exited; fixture.stop(true);
}
