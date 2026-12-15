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

Use literal Tailwind class names so source detection can find them. For conditional styling, select complete class strings instead of constructing utility names dynamically.

## Scope

- Original responsive Mongolian homepage, school information, academic catalog, achievement timeline, news index and reader, admissions interface, navigation and footer.
- School yearbook styling pairs Roboto Condensed with a PT Serif homepage heading, a navy campus photograph, sunflower yellow, cobalt and pink paper accents.
- Existing Supabase adapters, API routes, PDF guide, admin screens, and local admin demo retained. No environment secrets copied from the source.
- Mobile menu traps keyboard focus, closes with Escape, and restores focus. News dialogs have equivalent keyboard behavior. Achievement years support arrow keys, Home and End.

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

The live Next.js app caches its shared public dataset for five minutes using
Next's Data Cache. Server-rendered pages and `/api/site-data` reuse cached public
data under the same invalidation tag (Next may emit separate entries per bundle).
The key includes the Supabase project URL, and only successful public reads enter
the cache. Database errors keep the existing 503 behavior; a missing optional
Hall of Fame migration still permits the other content to load without caching
that partial result. Unconfigured browser-local demos bypass this cache.

Successful public CMS saves, deletes and publish toggles expire the data tag with
`revalidateTag(tag, { expire: 0 })`. The next public read fetches fresh data. Browser
refreshes and admin APIs retain `no-store`, so there is no second CDN/browser JSON
cache delaying edits. Each public page receives only its own content projection. Navigation brings a
new server-rendered projection; window focus refreshes the same page with
`/api/site-data?page=home|about|courses|achievements|news|apply`, with overlapping
requests sharing one fetch. Live pages use their server-delivered content on
mount instead of immediately downloading the dataset again. Preview pages load browser-local
CMS support on demand and continue to reflect local edits. Application results, sessions, uploads and audit logs never enter the
public cache. Changes made directly in Supabase are picked up by the five-minute
background revalidation; prolonged upstream failures can retain the last successful
cached value. A failed cache invalidation is logged without changing a successful
database save into a reported failure.

The public queries select explicit fields, preserving complete article bodies,
translations, bios, filters, nested courses/achievements and attribution. Admin
queries keep their full records. If adding a new public collection field, include it in
`src/lib/data/public-selects.ts` as well as the public type/UI.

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
all CMS invalidation paths, failure recovery, private results, and upload caching.
Use a normal deployment/preview to verify Vercel-specific cache behavior and the
negotiated `Content-Encoding` header; local integration does not emulate Vercel's CDN.

## Hall of Fame

Published records from the `hall_of_fame` CMS table appear at `/achievements#hall-of-fame`. The homepage links to this archive. Visitors can filter by scope or search by name, competition, medal or year. The seed snapshot has 172 records (42 international, 130 national). Students can appear in both categories. One unnamed record remains an unpublished draft. The bundled snapshot also supplies the unconfigured preview.

`src/lib/data/hall-of-fame.json` is the original attributed seed snapshot retrieved on 2026-09-05 from the public school Hall of Fame's `ouom.json` and `uom.json` at https://www.famhall.school11.edu.mn/. Its medal records currently extend through 2024. Names and medal facts come from that source, not sample generation. Portrait URLs follow the source site's rendered paths; failed images become initials. Years omitted by the source are explicitly labeled as unspecified. No live data synchronization is implied.

The original React implementation provides horizontal touch/trackpad and keyboard scrolling, previous/next controls, and automatic scrolling while visible. Hovering or focusing pauses motion; manual navigation pauses autoplay. A pause/resume control is available, and reduced-motion preference disables autoplay. Autoplay stops at the end rather than duplicating accessible content. Additional medals expand on demand.

## Cleanup and performance report

[Open the standalone HTML report](./PERFORMANCE_REPORT.html) for the implemented
cleanup, before-and-after asset sizes, live-site observations, validation, and
remaining performance opportunities. The report uses embedded styles and works
without an internet connection. Measurements come from local production builds;
production deployment has not been verified by this report.

After a production build, start the app on port 3017 and run
`bun scripts/measure-route-assets.ts http://localhost:3017` in a second terminal
to measure each route's initially linked JavaScript and CSS. The script reports
raw sizes and gzip estimates; it does not measure browser load times.

## Page payloads, article loading, and image delivery

The server caches the complete published dataset. Each page receives the
settings and collections it uses. Home gets up to three news summaries, the
historical timeline and podcasts. About gets management and year summaries.
Courses gets programs and calendar events. Achievements gets years and
medalists. News gets article summaries. Admissions uses only settings.
The legacy `/api/site-data` response remains available for compatibility.

Public article bodies load from `/api/news/[id]` when opening a news dialog.
Responses use `no-store` and the same public cache invalidation tag. Unpublished
or deleted articles return 404; backend failures return 503. Browser-local CMS
previews read their own stored articles and do not resurrect deleted seed records.
Dialogs retain focus trapping, Escape handling, loading/error states and retry.

Next's image optimizer now resizes images from public storage under the configured
Supabase URL, YouTube `/vi/` thumbnails, and the school's Hall of Fame `/image/`
archive. Unknown CMS origins, data/blob previews, and GIF/SVG files stay direct.
The remote allowlist in `next.config.ts` matches the browser policy. Fixed-width
Hall of Fame portraits use Next-generated 2x sources without repeating a long
srcset in each of the 172 archive records. Other approved images keep responsive
srcsets. Image failures retain the existing portrait/podcast fallbacks.

Hall of Fame scrolling schedules no animation frames while off-screen, the tab
is hidden, or hover/focus pauses it. Returning to visibility resets the elapsed
clock, preserves the scroll position and avoids a catch-up jump. Manual navigation,
end-of-list stopping and reduced-motion behavior remain available.
