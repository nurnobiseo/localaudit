# LocalAudit

A real local-SEO audit for any local business website. Paste a link, get a 0–100
score with a grade, a prioritised fix list, and every check explained in plain
words. Free forever — no card, no trial, no paid plans.

## What it checks (22 checks, 100 points)

| Group | Checks | Points |
| --- | --- | --- |
| Basics | Title, title length, meta description, description length, H1, viewport, canonical | 30 |
| Local signals | LocalBusiness JSON-LD, phone, address, NAP, city, service, Google Maps | 38 |
| Trust | Reviews wording, social profiles, opening hours | 14 |
| Technical | HTTPS, sitemap.xml, robots.txt, image alt text, TTFB | 18 |

Every check reads the live homepage server-side — no paid APIs (no DataForSEO,
Ahrefs, SEMrush, SerpApi), no rank data, nothing guessed. A check that cannot be
determined is marked **Unknown** with 0 points, never filled in with a guess.
"Opening hours" and "reviews" mean the words were found on the page; hours and
ratings are never claimed as verified.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start       # serve the production build
```

## API

```
GET  /api/audit?url=https://example.com&name=...&city=...&service=...
POST /api/audit   {"url": "...", "name": "...", "city": "...", "service": "..."}
```

Returns `{ ok, url, finalUrl, score, grade, checks, fixFirst, summary, data,
fetchedAt, ttfbMs, sizeKb }`. Invalid, unreachable, non-HTML, localhost and
private-address URLs return an honest error, never a score.

## Login (optional)

The audit works without login. To turn login on, set `NEXT_PUBLIC_SUPABASE_URL`
and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`), apply
`supabase/schema.sql` in the Supabase SQL editor, and add the site's redirect
URLs in Supabase Auth settings. Login uses real Supabase Auth (email/password +
Google), with `emailRedirectTo` pointing at `/auth/callback` on the live site.
