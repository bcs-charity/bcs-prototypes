# Improved-twin CMS backend — design, comparison, deploy plan

Status 26 Dec 2026: **deployed** after Jon approved free resources. Worker https://bcs-improved-cms-api.jlscott-uk.workers.dev, D1 bcs-improved-cms (c3eb92f9-061b-454c-ac72-893fed50ecb7), R2 bcs-improved-cms-media, schema+seed applied (49 docs), health/public verified, admin unauthenticated 401.
Frontend already wired: public pages fetch published content with bundled
fallback; admin loads server state, syncs drafts (debounced, conflict-aware),
publishes to server, uploads media to server; localStorage is now only an
offline cache. Until deployed, every call fails fast and current behaviour
is unchanged.

## Recommendation: separate Cloudflare Worker + D1 + R2

`bcs-improved-cms-api` (new Worker, not an extension of `bcs-possible2-api`,
which is dummy-data/TTL/no-personal-data by design), D1 `bcs-improved-cms`,
R2 `bcs-improved-cms-media`, all on Jon's Cloudflare account for now —
same placeholder pattern as Possible 2, recreatable under a charity account
later (export = seed.sql shape + D1 dump + R2 objects). No secrets to paste:
Google ID tokens are verified against Google's JWKS with the existing
client ID and Jon/Dave allowlist (`jlscott.uk@gmail.com`,
`davescott121@gmail.com`, `davescott@bereavementcareandsupport.co.uk`)
enforced server-side on every admin route.

- Documents: one row per page (48) + one `site` doc (navigation, languages,
  forms). Draft + published JSON, revision counters, optimistic concurrency
  (`baseRev`/`If-Match` → 409 with who/when, never silent overwrite).
- Publish: D1 batch — published := draft, revision snapshot, audit row.
  History: last 50 revisions per doc. Rollback: republishes an old revision
  as a new revision (history never rewritten). Audit: actor/action/target.
- Locked safeguarding: seed captures locked blocks, locked page title/H1,
  locked form fields + consent/privacy notices, language notices, and the
  safeguarding-nav requirement into `locked_json`; draft save, publish and
  rollback all reject changes server-side (422), so UI bypass cannot publish
  altered safeguarding/crisis wording. HTML sanitised server-side too
  (script/iframe/handlers/`javascript:` stripped).
- Media: authenticated upload (image types only, ≤5MB, alt text required
  before upload), bytes in R2, metadata in D1, served immutable-cached at
  `/media/<id>`; PATCH alt/focal/crop, DELETE soft-deletes + removes bytes.
- Public: `GET /api/public/page/<slug>`, `/api/public/site` — published
  only, `Cache-Control: no-store` (a publish must be visible on the next
  public read; cached copies hid newly added sections), ETag. Prerendered bundled
  content remains the SEO/first-paint/offline fallback; hydration swaps in
  the server version when reachable.
- Cost: Workers/D1 free tiers cover this by orders of magnitude
  (48 docs, two editors). R2 free tier is 10GB; R2 is already enabled on
  the account (existing buckets), so no new billing setup expected.

## Alternative considered: GitHub publish

Worker holds a GitHub token, publish commits content JSON to
`bcs-charity/bcs-prototypes` and Pages redeploys. Rejected as primary:
needs Jon to paste a server token (new secret, rotation burden), publish
latency is a full rebuild/deploy (minutes, can fail), drafts/history/audit
become git archaeology Dave cannot use, media commits bloat the repo, and
concurrent edits conflict in git. It remains a good *export/backup* path:
nightly or on-publish snapshot of published JSON to the repo can be added
later with the existing PAT route, without making git the live store.

## Exact deploy sequence (after Jon approves creating resources)

All via existing `custom.cloudflare-wrangler` helper (token already proved
for whoami/D1 list/R2 list; Workers Scripts Edit scope is the one
unproven permission — first deploy attempt will show it):

```bash
H="python3 ~/workspace/custom-connectors/custom.cloudflare-wrangler/bin/wrangler.py"
$H d1 create bcs-improved-cms            # note database_id
$H r2 bucket create bcs-improved-cms-media
# put database_id into cms-worker/wrangler.toml (from wrangler.toml.example)
$H d1 execute bcs-improved-cms --remote --file ~/workspace/bcs-prototypes-repo/cms-worker/schema.sql
node ~/workspace/bcs-prototypes-repo/cms-worker/scripts/seed.mjs
$H d1 execute bcs-improved-cms --remote --file ~/workspace/bcs-prototypes-repo/cms-worker/seed.sql
$H deploy --config ~/workspace/bcs-prototypes-repo/cms-worker/wrangler.toml
curl https://bcs-improved-cms-api.jlscott-uk.workers.dev/api/health
curl https://bcs-improved-cms-api.jlscott-uk.workers.dev/api/public/page/index
```

Then: rebuild/push improved twin (frontend already points at that URL),
signed-in phone CMS test (edit → draft sync → publish → public page shows
it → rollback), media upload test with a non-personal image, locked-page
publish rejection test. Dave/Beans not told until Jon okays, as before.

## Decision made

Jon approved creating the three free-tier resources on 26 Dec 2026. Deployed same day; no spend, no new secret.
