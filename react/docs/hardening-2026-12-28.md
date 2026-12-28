# Technical hardening — 28 Dec 2026

Commissioned by Jon from the external design/functionality review.
Hardening only: no homepage shortening, no section moves, no content or
label changes Dave owns, no migration-gated changes (prototype bar,
`noindex` and title suffix stay). Dave was asked not to push to main
during this work to avoid clashes. Standing permission recorded: Jon's
requested repo work may be fetched, built, tested and pushed via the BCS
PAT connector without a second confirmation.

## Done

- Focus outline: deep-green ring with pale halo (inverted on dark bars),
  readable on cream/white/sage/dark-green. Bright gold `#d9a400` audited:
  borders only, never body text.
- Mega menus keyboard-operable: ArrowDown opens and focuses first link,
  ArrowUp/Down cycle, Home/End jump, Escape closes and refocuses the
  button, focus leaving the menu closes it.
- Stats ticker pauses on hover/focus; a later reduced-motion rule that
  re-enabled the animation was overridden so reduced motion truly stops it.
- 320px/200% zoom guards: no horizontal scrolling, brand/utility/mobile
  actions wrap or shrink, long emails wrap anywhere.
- No-JS: pages are prerendered; a `<noscript>` block now carries crisis
  numbers, phone and email on every page.
- Wizard: result cross-links to the other two routes, consistent
  "you can also just call" line, deep links (`?for=grieving&need=talk`)
  open straight at the result and update the URL.
- Search: synonyms/misspellings (lonely, cremation, funeral, kids, grief…),
  zero-results guidance to wizard/contact/phone.
- Footer sentence case, `bit.ly` expanded to its real Drive destination,
  leaflet self-hosted as `bereavement-care-leaflet.pdf`, crisis wording
  and order matched to the crisis strip, decorative emoji removed from
  UI links (home, phone, support, listen/search).
- Donate: one filled-green pill treatment in header, mobile bar and
  homepage CTA. Labels and wording unchanged.
- Images: 97 charity images self-hosted under `assets/img/` (was hot-linked
  from the twin domain and wsimg), responsive WebP variants (480/800/1200)
  with `srcset`/`sizes`, width/height from `src/content/image-manifest.json`,
  hero `fetchpriority=high`, lazy below the fold. Conference carousel data
  self-hosted (`assets/conf45-images.js`).
- Logo: exact familiar live logo now a file (`bcs-live-logo.png`, same
  transparent PNG Dave approved) instead of 48 KB base64 in the JS bundle.
  Deliberately not swapped for the newer `bcs-logo.svg` identity — that is
  Dave's call, not a hardening fix.
- Audio: six short Listen recordings self-hosted (`assets/audio/*.mp3`)
  with a native `<audio controls preload="none">` player and duration in
  the label. Podcasts and videos stay on Drive/Vimeo (size and ownership);
  no transcripts exist yet, so none were invented — Dave/content item.
- Languages: `lang`/`dir` already correct on the native experience
  (Urdu/Arabic RTL); anchors verified against the language metadata in
  the SEO pack. Translation meaning untouched.
- SEO: dormant launch pack built behind `BCS_MIGRATION_SEO=1`
  (default off). See `docs/seo-launch-pack.md`.
- Performance: pages already prerendered and code-split per page; admin
  and languages are lazy chunks. No further splitting attempted — the
  remaining bundle is content/CMS, and risk outweighs gain pre-migration.

## Deliberately not done (Dave / migration)

Homepage length and repetition, language-strip placement, donate label
and impact amounts, "Advanced personal info" plain-English subtitle,
hero image licence proof, native-speaker checks, transcripts, podcast
hosting, prototype chrome/`noindex`/title removal, canonical/sitemap
application, user testing. Forms and DNS handled separately by Jon/Dave.
