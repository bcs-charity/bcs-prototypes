# BCS volunteer/training portal — Jon-side proof

Real authenticated portal, dummy data only. Jon authorised dummy data that
looks real on 29 Dec 2026. No real personal, client or safeguarding-case
data belongs here.

## Where it runs (for now)

- Worker: `bcs-volunteer-portal-api` on Jon's Cloudflare account
  (`jlscott.uk@gmail.com`), https://bcs-volunteer-portal-api.jlscott-uk.workers.dev
- D1: `bcs-volunteer-portal` (`7b999464-2750-4be0-93e7-e056257a7e8c`) —
  sessions, courses, resources, policies, updates, contacts, dummy
  availability submissions, audit log. Every seeded row has `is_dummy=1`.
- R2: `bcs-volunteer-portal-files` — dummy route cards/checklists/guides,
  served only through authenticated `/api/files/<key>`.
- Frontend: mockup prototype `volunteers.html`. The static page holds no
  portal content; it fetches dummy content from the Worker after sign-in.
  If the Worker is unreachable the portal stays closed (honest fallback,
  no local copy). Frontend must stay on an origin authorised for the
  existing Google client ID (github.io is; workers.dev is not assumed).

## Auth

Google ID token verified server-side in the Worker: RS256 signature
against Google JWKS, audience = existing BCS client ID, issuer, expiry,
`email_verified`, and Jon/Dave allowlist (`jlscott.uk@gmail.com`,
`davescott121@gmail.com`, `davescott@bereavementcareandsupport.co.uk`).
Unauthenticated `/api/*` (except `/api/health`) returns 401. Role preview
(listener/children/groups/office/trainer/admin) is a Jon/Dave preview
selector, not a real permission — real roles are Dave's to confirm.

API: `GET /api/health`, `GET /api/me`, `GET /api/portal?role=`,
`GET /api/resources?role=&tag=&q=`, `POST /api/availability`,
`POST /api/community` (announcement/thread/reply/shoutout/heart/swap/
resource comment/poll vote), `GET /api/audit`, `GET /api/files/<key>.txt`.
Views, downloads, availability and community actions are audit-logged.

## Team connection layer (29 Dec 2026)

Modern team-space UI with dummy data only: team directory, message
board/announcements, discussion threads with replies, buddy/mentor and
supervision circles, calendar with cover/offers/swaps, shared resources
with team comments, shoutouts/thanks with hearts, team polls, shared
document collaboration placeholders, and a notifications-digest preview.
All seeded rows are `is_dummy=1` (`community.sql`, appended to
`schema.sql`).

Safeguarding boundary is explicit in UI and enforced server-side for
community posts: connection, learning and logistics only; no client
discussion, and posts containing email addresses, phone numbers or
NHS-number-like identifiers are rejected. Concerns belong in
supervision and the safeguarding route; immediate danger is 999.

## Costs

Workers/D1/R2 free tiers cover this proof by orders of magnitude
(100k Worker requests/day, 5 GB D1, 10 GB R2 storage on free plans;
Jon's account already has R2 enabled for the CMS placeholder). Expected
cost £0 at prototype volume. Confirm current Cloudflare pricing before
any real-data use.

## Migration to charity later

Recreate Worker + D1 + R2 on the charity Cloudflare account (Dave
authorises R2 billing there, as with CMS), export/import D1
(`wrangler d1 export`), copy R2 objects, point the frontend `API`
constant at the charity workers.dev/custom domain, add that origin to
the Google client ID and Worker CORS allowlist, replace dummy seed with
Dave-confirmed content/roles/escalation routes, and only then consider
real volunteer data with Dave-confirmed data rules. Jon-side copy is
deleted after charity proof, like the CMS placeholder.

## Proof still owed

Real Jon and Dave Google sign-in in their own browsers (headless tests
mock the API; no real credential was used). Dave to shape pathways,
supervision rhythm, designated-lead route and real content.


## Google Workspace placeholders + UI polish (29 Dec 2026)

Dave administers the charity Google Workspace and Jon has full access
for experiment/development, with no sensitive data. The portal now has
a Google Workspace section with dummy placeholder cards for Drive,
Docs, Sheets, Calendar, Meet, Groups, Chat, Forms and Gmail digest
(`workspace.sql`, appended to `schema.sql`). Links point at public
Google Workspace product pages until Dave confirms real shared
drive/calendar/group/form destinations; opening a placeholder is
audit-logged. No third-party data SaaS is introduced.

UI polish without a framework rewrite: Lucide icons (ISC) inlined
from the `lucide-static` npm package (no CDN), gentle rise motion
with `prefers-reduced-motion` respected, a month-calendar preview
from dummy sessions, a board editor toolbar (bold/italic/list/
heading), and a team directory cards/table toggle. Radix-style
primitives were not adopted because the frontend is intentionally
vanilla static HTML/JS served from GitHub Pages; accessible native
controls (buttons, selects, aria-pressed toggles, labels) cover the
same needs without a React dependency. Revisit if the portal moves
to a React app.


## Actual dummy Workspace integrations (29 Dec 2026)

Created via connected Google connectors acting as Jon, inside the
charity-owned “Jon website” Drive folder, shared writer to Dave's
charity account. Owner is Jon (connector account) until Dave moves/
recreates under charity ownership — recorded honestly, dummy only.

- Drive folder: https://drive.google.com/drive/folders/1pAoKSuyTEtz8GUvsFOoQeZfodoTh3bQO
- Docs welcome pack: https://docs.google.com/document/d/1ATbUwKiPep7_KfTXH0B58u_jW-2Pv9_6aLv8nGui2NM/edit?usp=drivesdk
- Sheets rota/resources: https://docs.google.com/spreadsheets/d/1RnRCJsj1nSlL2U4W2xSjdzRh3Q7tWoYv-w8rJwfpyEs/edit?usp=drivesdk
- Forms availability (responder): https://docs.google.com/forms/d/e/1FAIpQLSe8rN3HJRLcOHkiuM81nHV8RS-HHQgxQ7WbmrI3jucbiF6g8g/viewform
- Calendar: dummy secondary calendar shared writer to Dave; event https://www.google.com/calendar/event?eid=NzByNTJ0ZmkwZGszZXFwaWo5djZzbnE2azggNmU5MmIyOWU3YTliMzMwNjE0MDg0ODcxOGViMTk2OGVkNWI4MDVhOGQwY2ZhYzU5OGZkZTcxZDMxNmI1OTFjNEBn
- Meet: https://meet.google.com/nrd-ehep-fxy
- Gmail: dummy weekly-digest draft created in Jon Gmail, not sent.
- Groups/Chat: still placeholders — no connector route to create
  charity Groups/Chat spaces; Dave creates those in Workspace admin.
- Apps Script bridge: `apps-script/Code.gs` ready to deploy in the
  charity Workspace account (digest draft, calendar event, sheet
  append, drive list; boundary checks; dummy only). Deployment needs
  Dave/Jon in the charity account browser — not yet deployed.

## npm polish bundle

`frontend/portal-libs-entry.js` bundles FullCalendar (calendar),
TipTap (board editor), TanStack Table v8 (team table), Uppy
(authenticated dummy upload to Worker/R2 `/api/upload`, 2 MB cap),
Motion (hero animation) and Lucide icons, with Radix colour tokens
in CSS. Radix React primitives were not adopted: frontend is vanilla
static, native accessible controls cover the need. Bundle is
lazy-loaded only after sign-in so the gate stays light. Build:
`npx esbuild frontend/portal-libs-entry.js --bundle --minify
--format=iife --outfile=frontend/assets/portal-libs.js`.

## Practice handbook — dummy training only

Authenticated `GET /api/handbook?role=...` serves fictional scenarios,
chapters, micro-drills, phrase/record/SBAR labs, role pathways, an
open-source register with attribution/licence/exclusions/review dates, and a
link-only external learning shelf from `src/handbook.js`. Scenario flow is
Prepare → Notice → Make sense → Stay with the person → Act within role →
Record and escalate → Reflect and revisit, with fact/inference/unknown/
protective cue sorting, concern/confidence calibration, assumption check and
dimensional debrief. `POST /api/handbook/complete` validates answers,
confidence and notice classifications and audit-logs only counts. No AI, no
free text and no real case details are accepted. Open-licensed core: OU
OpenLearn CC BY-NC-SA, GOV.UK OGL, Pressbooks CC BY-NC-SA and MedEdPORTAL
patterns; MindEd/Child Bereavement UK/Mind/Sands/MindWell are link-only
pending permission. Dave/trustees must confirm designated lead/deputy,
Harrow/Hillingdon routes, records, lone-working, language fallback and
suicide/self-harm protocol before real volunteer use.

## QR poster generator (29 Dec 2026)

Authenticated dummy poster generator in the portal: flyer-wave
cream/green/gold design, cleaned logo, licence-clean translucent amber glass heart-hands image,
venue/group/language/destination choices, A4/A5 print. QR codes are
generated locally in the browser with qrcode-generator (MIT,
lazy-loaded after sign-in); no external QR service. Translated lines
reuse existing draft, native-unchecked language strings and keep the
English-support/no-translators/bilingual-adult boundary. Generate
and print actions POST to authenticated `/api/poster` and are
audit-logged. Dave checks wording/venues/translations before real use.
