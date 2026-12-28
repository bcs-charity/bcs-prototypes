# SEO launch pack — built, dormant, not applied (28 Dec 2026)

Jon's instruction: build what we need now, do not apply it. Dave has asked to
understand the SEO effect with no rush; nothing here changes the live site,
the prototype, or what search engines see today.

## What exists

- `react/scripts/seo-launch-pack.mjs` — generator. Run it any time with
  `node scripts/seo-launch-pack.mjs`; it only writes to
  `react/seo-launch-pack/` in the repo, never into served output.
- `react/seo-launch-pack/seo-data.json` — per-page title, description,
  canonical URL, Open Graph and Twitter tags, `lang`/`dir` metadata
  (including Urdu/Arabic `rtl`), language metadata, Organization/NGO
  structured data and the old-URL redirect map. The 19 pages that had no
  description of their own originally shared one generic fallback text.
  Page-specific proposed replacements were drafted against page content
  on 28 Dec 2026 (`PROPOSED_DESCRIPTIONS` in the generator, marked
  `descriptionSource: "proposed-dave-review"` in the data), together with
  proposed charity-named titles for the nine of those pages whose title
  had none. They are proposals only: `descriptionNeedsReview` stays
  `true` until Dave approves or rewrites them, and the generic fallback
  remains in the generator for any future page without a description.
  The proposals avoid prices, staff/trustee names and founding-year
  claims so they do not go stale or pre-empt Dave's accuracy checks.
  One pre-existing duplicate was left untouched for Dave: the Languages
  page reuses the homepage description word for word.
- `react/seo-launch-pack/sitemap.xml`, `robots.txt`,
  `structured-data.jsonld`, `redirects.json` — ready-made files, held in
  the repo only. No sitemap has been submitted anywhere; no robots file
  is served; no redirect in this pack is active on the live domain.
- Helpful 404 already exists in the improved twin (search, home, phone,
  Samaritans) and the clean-path redirect map already runs inside the
  prototype's 404 for old bookmarks.

## Current served state (flag off, the default)

The prototype at `bcs-charity.github.io/bcs-prototypes/improved-react/`
remains exactly as before in SEO terms: `noindex, nofollow` on every page,
"— Improved React prototype" title suffix, prototype utility bar, no
canonical pointing at the live domain, no sitemap/robots served. This was
verified on the flag-off build and on the served site after the hardening
push.

## Switch-on (only at Dave's migration decision)

1. Dave approves migration and the proposed descriptions/titles flagged
   `descriptionNeedsReview` / `titleNeedsReview`.
2. Build with the explicit flag: `BCS_MIGRATION_SEO=1 npm run build`.
   This removes `noindex`, drops the prototype title suffix, and adds
   per-page canonical, Open Graph/Twitter and NGO JSON-LD, and copies
   `sitemap.xml` + `robots.txt` into the output.
3. Remove the prototype utility bar / Compare twin / CMS links in the same
   migration change (deliberately not part of the flag, so a test build
   can never look live by accident).
4. Point website DNS at the new host (email/MX untouched), verify forms,
   CMS, languages and phone journeys on the live domain.
5. Submit `https://bereavementcareandsupport.co.uk/sitemap.xml` in Google
   Search Console (charity account) and watch coverage for the first weeks.

## Rollback

Rebuild without the flag (`npm run build`) and redeploy: `noindex`,
prototype titles and no-canonical state return immediately. If DNS has
moved, point website DNS back to 123 Reg (builder kept as rollback);
email is never touched by either direction. Removing the sitemap from
Search Console is optional — a sitemap that 404s is simply ignored.

## Test proof

Flag-on build was run only into a throwaway copy to prove titles,
canonical, OG/Twitter, JSON-LD, sitemap and robots generate correctly;
it was not pushed or served. Flag-off served output was checked for
unchanged `noindex`, prototype suffix/bar and absence of live canonical,
sitemap and robots.
