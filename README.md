# School 11 — original Mongolian frontend redesign

An independent redesign in a new folder, based on the data and application logic in `../school11-alt`. The two source projects are untouched.

## CMS and backend

See [CMS_SETUP.md](./CMS_SETUP.md) for database setup, migrations, the editing map, and verification details. `/admin/mock` previews managed content locally. `/admin/login` uses the authenticated backend.

## Run locally

```sh
bun install
bun run dev --port 3011
```

Open http://localhost:3011. Production: `bun run build`, then `bun run start --port 3011`.

## Styling

Tailwind CSS v4 runs through `@tailwindcss/postcss`. The root stylesheet loads the theme, base rules and utilities. See [design.md](./design.md) for the visual direction and review checklist.

- `src/styles/theme.css` maps the school's colors, fonts and spacing to Tailwind utilities.
- `src/styles/base.css` supplies the reset, shared tokens, school identity, keyboard focus and reduced-motion behavior.
- The public layout loads `src/styles/public.css`. Home, news, achievements, calendar, staff profiles and timeline load their own styles. The admin layout loads `src/styles/admin.css`.
- `src/components/site/school-brand.tsx` supplies the short school name and the current 1947–2027 mark. Keep the browser and Apple icons in sync with `public/school-anniversary-mark.webp`.

The site serves local WOFF2 subsets from `src/app/fonts`, alongside the SIL Open
Font Licenses. `school-ui.woff2` comes from [Roboto Condensed](https://github.com/google/fonts/tree/main/ofl/robotocondensed)
and covers Mongolian Cyrillic, basic Latin and common punctuation at weights
400–900. Only the homepage uses `school-title.woff2`, a renamed subset of
[PT Serif Bold](https://github.com/google/fonts/tree/main/ofl/ptserif) called
XI Title. It contains the letters in `schoolBrandName`. Regenerate that subset
if the school name changes. Neither font requires a network fetch at build time.

Use literal Tailwind class names so source detection can find them. For conditional styling, select complete class strings instead of constructing utility names dynamically.

## Scope

- Original responsive Mongolian homepage, school information, academic catalog, achievement timeline, news index and reader, admissions interface, navigation and footer.
- School yearbook styling pairs Roboto Condensed with a PT Serif homepage heading, a navy campus photograph, sunflower yellow, cobalt and pink paper accents.
- Existing Supabase adapters, API routes, PDF guide, admin screens, and local admin demo retained. No environment secrets copied from the source.
- The mobile menu and article reader use a native dialog with keyboard focus restoration, Escape and backdrop dismissal. Achievement years start with the most recent year and support arrow keys, Home and End. Playback starts on request.
- Public links keep the current page visible during navigation. A thin indicator appears after 150 ms on slow requests. Only the admin section uses a full-page loading screen.
- Admissions offers a direct download and only loads the PDF viewer when a visitor opens the preview. Web Analytics loads on Vercel deployments.

## Content and inspiration

Phillips Exeter Academy (https://exeter.edu/) and Highgate School (https://www.highgateschool.org.uk/) informed only the information hierarchy: school identity, academics, school life, news, and admissions. No school copy, branding, images or source code was taken from those sites. The visual composition and Mongolian homepage copy are original.

The school provided the 1947–2027 anniversary artwork. The campus photograph comes from the source project and carries an iKon watermark. Retain its attribution and confirm publication permission or replace it with a school-owned photograph before launch.

Fallback news, teachers, timelines, statistics, contact information and the inherited admissions PDF are preview content and require school review. When Supabase is unconfigured the site shows a Mongolian preview notice and labeled sample memories. Do not publish sample achievements as verified facts. Configure Supabase with the existing environment variables to use approved school content. The admissions result API requires its backend configuration; local preview does not fabricate admission decisions.

Public navigation intentionally excludes the admin area, empty social links, and the inherited decorative game. All public text uses Mongolian; the location is Ulaanbaatar, Mongolia.

## Checks

```sh
bun run lint
bun run typecheck
bun test
bun run check:secrets
bun run build
```

## Public data caching and upload compression

Each server-rendered page and its matching `/api/site-data?page=...` refresh
request only the collections needed for that page. Next's Data Cache reuses each
successful anonymous Supabase GET for five minutes across routes. The request
URL includes the project, query columns, and filters. Overlapping requests on
one server worker share an in-flight read until it settles.

| Page | Collections read on a cold cache | Reads |
| --- | --- | ---: |
| Home | Settings, news summaries, timeline, podcasts | 4 |
| About | Settings, teachers, achievement years | 3 |
| Courses | Settings, course sections with items, events | 3 |
| Achievements | Settings, years with achievements, Hall of Fame | 3 |
| News | Settings, news summaries | 2 |
| Admissions | Settings | 1 |

Visiting all six pages within one cache window uses nine distinct reads.
Opening an article can add one read for its full text. The compatibility
endpoint `/api/site-data` still returns the full public snapshot, including
translations and complete articles. Ordinary page visits never request it.

Successful CMS writes expire just the affected collection with
`revalidateTag(tag, { expire: 0 })`. Child records expire their joined parent
query. News changes expire the summaries, full list and article details
together. Pending reads of that collection on the same worker are canceled and
retried after an edit. Changes made directly in Supabase rely on five-minute
background revalidation. If revalidation fails, the last successful value can
remain available. Failed CMS invalidation is logged separately from the save.

Browser JSON responses remain `no-store`. Navigation uses the server-rendered
content and window focus refreshes the current page. If a required query fails
on a cache miss, that API request returns 503. A missing optional table can
temporarily produce an empty list without caching the fallback. Local previews
bypass the shared cache. Private lookups, sessions, admin data, uploads and
audit logs always stay outside it.

The CMS uses `/api/admin/bootstrap?section=...` to validate the session and
retrieve only the current editor's records in one request. The dashboard needs
no database queries. Editors use one to three queries and reload only their
own section after changes. The authenticated endpoint without a section remains
available for older clients. Public query fields live in
`src/lib/data/public-selects.ts` and the collection loaders in `src/lib/site-data.ts`.

Uploads use the existing browser WebP encoder at 88% quality with high-quality
resizing: portraits up to 800px, news/achievement images up to 1600px, and hero
images up to 2560px on their longest side (1600px if encoding exceeds 4 MiB).
Images are never enlarged. Logos fitting the upload budget and all PDFs keep
their original bytes; animated WebP and already suitably sized WebP are preserved.
Oversized logos still use the resize path to retain their upload compatibility.
If conversion is unavailable or larger, the original file is
uploaded subject to the existing server limits. Transparent backgrounds are
preserved. New images use one-year storage cache headers and new UUID filenames
for every replacement; PDFs retain a one-hour TTL. Existing stored files and
pasted external image links are not modified.

Text compression remains provided by Next.js/Vercel (gzip/Brotli negotiation),
without custom compression middleware or a new dependency. The existing Vercel
request-size limit still applies to uploads; this change does not alter PDF limits
or introduce a new upload transport.

After building, run `bun run test:cache` for a production-server integration test
against an ephemeral loopback Supabase fixture. It overrides database/auth settings,
does not contact the real database, and checks cache reuse across SSR/API requests,
concurrent reads, all CMS invalidation paths, section-specific admin loads,
failure recovery, private results and upload caching.
Use a normal deployment/preview to verify Vercel-specific cache behavior and the
negotiated `Content-Encoding` header; local integration does not emulate Vercel's CDN.

## Hall of Fame

Published records from the `hall_of_fame` CMS table appear at `/achievements#hall-of-fame`. The homepage links to this archive. Visitors can filter by scope or search by name, competition, medal or year. The seed snapshot has 172 records (42 international, 130 national). Students can appear in both categories. One unnamed record remains an unpublished draft. The bundled snapshot also supplies the unconfigured preview.

`src/lib/data/hall-of-fame.json` is the original attributed seed snapshot retrieved on 2026-09-05 from the public school Hall of Fame's `ouom.json` and `uom.json` at https://www.famhall.school11.edu.mn/. Its medal records currently extend through 2024. Names and medal facts come from that source, not sample generation. Portrait URLs follow the source site's rendered paths; failed images become initials. Years omitted by the source are explicitly labeled as unspecified. No live data synchronization is implied.

Search and scope filters cover every published record. The server renders the
first five cards. As the visitor approaches the end of the row, the browser adds
another five. A “Цааш үзэх” button also allows manual loading. The row supports
touch, trackpad, arrow keys and previous/next buttons. Additional medals expand
on demand.

## Cleanup and performance report

[The October 2026 report](./PERFORMANCE_REPORT.html) records an earlier review.
Its asset sizes and live-site observations predate the branding and rendering changes.

After a production build, start the app on port 3017 and run
`bun scripts/measure-route-assets.ts http://localhost:3017` in a second terminal
to measure each route's HTML, initially linked JavaScript, CSS and preloaded fonts.
The script reports raw sizes and gzip estimates. Use the browser's Network and
Performance panels for actual transfer sizes and timings.

## Page payloads, article loading, and image delivery

Each page receives the
settings and collections it uses. Home gets up to three news summaries, the
historical timeline and podcasts. About gets management and year summaries.
Courses gets programs and calendar events. Achievements gets years and
medalist profiles sorted by editorial order and medal year. News gets article
summaries. Admissions uses only settings. The complete `/api/site-data`
response retains source attribution and translations for other consumers.

The archive filters and sorts all news summaries, then shows batches of twelve.
Loading the next batch moves keyboard focus to the first new article.
Public article bodies load from `/api/news/[id]` when opening a news dialog.
The server checks the published index before fetching one article. Unknown IDs
cannot create per-article database queries or cache entries. Unpublished and
deleted articles return 404. Backend failures return 503. Browser-local CMS
previews read their own stored articles and do not resurrect deleted seed records.
Dialogs retain focus trapping, Escape handling, loading/error states and retry.

Next's image optimizer now resizes images from public storage under the configured
Supabase URL, YouTube `/vi/` thumbnails, and the school's Hall of Fame `/image/`
archive. Unknown CMS origins, data/blob previews, and GIF/SVG files stay direct.
The remote allowlist in `next.config.ts` matches the browser policy. The campus
photo is visible in the initial HTML with high fetch priority. The browser selects
an appropriate resolution for the school mark and each portrait. Portraits load
at low priority and use initials if a request fails.

Hall of Fame scrolling schedules no animation frames while off-screen, the tab
is hidden, or hover/focus pauses it. Returning to visibility resets the elapsed
clock, preserves the scroll position and avoids a catch-up jump. Manual navigation,
end-of-list stopping and reduced-motion behavior remain available.
