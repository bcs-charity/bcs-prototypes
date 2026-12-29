# Mockup prototype parity layer

Noindex whole-site design prototype. It is a lean static presentation layer generated from the improved twin content base (`react/src/content/page-data/*.json` and `meta.json`), reusing improved-twin assets, translated native forms and CMS/admin rather than rebuilding those systems.

Regenerate from a fresh `bcs-charity/bcs-prototypes` checkout:

```bash
BCS_REPO_ROOT=/path/to/bcs-prototypes python3 mockup-prototype/tools/sync-from-twin.py
```

The generator preserves `mockup-prototype/assets/style.css` and `app.js`, writes core pages, deliberate alias redirects for legacy/missing twin routes, generated search index, and Listen transcript pages when the Whisper transcript pack is present locally. Prototype forms post to the charity Apps Script endpoint; translated forms link to the improved twin routes with `?lang=`. Admin/CMS is a Dave-only link to `../improved-react/admin.html`.

Do not remove noindex or treat this as live. Dave approval is required before any design port into the improved twin or migration.

## Checking needed — 29 Dec 2026

Children/young-people scope was aligned to the specialist wording: children aged 5 to 17 and young people aged 18 to 25. Office hours remain Monday, Wednesday and Thursday, 9am to 3pm. Listen transcripts were cleaned against public/live information, use generic Question/Answer labels, and are linked beside Listen audio. Dave checking is still needed for final transcript wording and service-scope facts; he can change them later.


## Content/signposting logical fixes — 29 Dec 2026, Dave checking needed

Jon authorised logical fixes, Dave paused pushes. Past 16 Dec 2026 Carol Singing removed from Future/Upcoming events (history retained in Previous Events); employee portrait placeholder wording hidden; callback wording now states usually within two working days and office days Monday/Wednesday/Thursday 9am–3pm; easyfundraising cause `bcharrow` restored on Donate/Join pages after cause verified live in audit/search; leaflet and document downloads self-hosted from charity assets instead of builder CDN/parity hostname where licence-safe; privacy policy draft update covers native forms to admin@ via charity Apps Script, language-used/safe-contact metadata, browser language memory and restricted CMS editors. Founding wording aligned to founded 1981 (book title 1980–2025 retained as title) and children scope 5 to 17 / young people 18 to 25. Dave/office checking still needed for callback practice, easyfundraising account ownership/branding, privacy draft approval, founding/book dates, trustees/prices/ownership/fees — none invented.


## Mobile language UX — 29 Dec 2026

Language choices use a static expandable selector in the HTML of every main page instead of a horizontally scrolling strip or a JavaScript-only transformation, and prototype CSS/JS URLs are versioned so phones cannot keep serving the old strip/bar from cache. Bump the asset version when shared CSS/JS changes. There is no homepage middle language block (top selector plus concise boundary is enough) and no persistent bottom emergency bar; the floating mobile controls are Call / Get help / Donate, and urgent help remains in the utility dialog and in-page urgent section. Preserve the explicit boundary everywhere: translated information/forms, human support in English, no translators provided, visitor's own bilingual adult if needed.

## Professional footer — 29 Dec 2026

The prototype footer is a warm deep-green hierarchy, not a wall of underlined capitals: brand/mission/charity number, a distinct contact block with prominent phone, sentence-case Explore links, and Volunteers login plus CMS/Admin (Dave only) discreetly in the legal utility row. Keep this structure in `tools/sync-from-twin.py` when regenerating and bump the shared asset version after footer CSS changes so phones do not retain the old footer from cache. Beside the footer logo, in smaller text, sit “Supporting you through grief and loss.” and “Registered charity no. 1157002” to trim vertical space; do not move them back underneath the logo.


## Native language switching — 29 Dec 2026

The language selector switches the current prototype page in place; it does not redirect to the improved-twin language portal. `assets/language-switch.js` lazy-loads `assets/language-data.js` (a subset of the existing draft, native-unchecked portal/form-shell strings) only when a non-English language is chosen, sets `lang`/`dir` (Urdu/Arabic RTL), shows the translated information panel with the English-support/no-translators/bilingual-adult boundary, remembers the explicit choice in `bcs-language`, keeps `?lang=` on internal and form links, and drives native form language buttons on form pages. English is a selector option and restores the page. Regeneration via `tools/sync-from-twin.py` must preserve the native selector links, English option and switcher script; do not reintroduce `../improved-react/languages.html` selector links.

## Deft modern batch — 29 Dec 2026

Platform-led polish appended to `assets/style.css` / `assets/app.js` (search for “Deft modern batch”): cross-document View Transitions (reduced-motion off), container queries + fluid type/space tokens, OKLCH colour tokens (contrast-checked; gold darkened to pass AA on sand), native popover language panel (existing `.lang-panel` node moved, so native language switching handlers are preserved), command-style search dialog (Ctrl/Cmd+K, grouped results, skeleton while the index loads; `search.html` remains the fallback), subtle CSS scroll-driven reveals, homepage bento section, skeleton next-session cards, glass only on sticky header/floating bar. Regeneration via `tools/sync-from-twin.py` must reapply this layer and the homepage bento. Cache version `20261229-11`.


Guided next step: homepage hero, Start here, showcase and floating Get help open a native dialog (`data-guided-open` in `assets/showcase.js` / `assets/showcase.css`). Three taps — relationship, timing, what feels possible — use fixed deterministic rules to recommend one personalised next step (phone/form with office-open state and language, nearest calculated group, Listen, child referral, supporting-someone resources, or urgent safeguarding routes). No AI chat, account or tracking; answers are not sent. Saving is explicit and device-only (`bcs-guided-next-step` in localStorage) with resume/change/clear on the homepage. No-JS fallback is `get-help.html`. Regeneration must preserve the hero button, launch card, sticky attribute and guided layer.


Speech-to-text form filling: message/detail text fields in prototype native forms offer optional dictation (`assets/speech` layer appended to `assets/forms.js`, styles in `assets/forms.css`). Browser SpeechRecognition only; on-device `processLocally` is requested where exposed, otherwise explicit opt-in explains the browser speech service may process audio. The site does not record/store voice and no LLM receives it; only reviewed text enters the field. Typing fallback, permission/no-speech/network errors, interim preview, stop control and aria-live status included. Cache version for form assets `20261229-12`.

## My plan and practical checklist — 29 Dec 2026

Prior-art checked against the 24 Dec catalogue/vision: personal plan save/print/share (Talk Grief/Jointly/GriefShare, verdict Adapt, on-device first, no account) and timed practical-admin checklist (Untangle/Cruse/GOV.UK Tell Us Once, verdict Adopt, dated/reviewed, signpost advice services). `my-plan.html` is created from the guided three-tap result when the visitor explicitly saves (`bcs-my-plan` localStorage), with tick-off progress, add/remove own steps, print, share (Web Share/clipboard), change answers and clear; homepage resume links to it. `practical-checklist.html` is timed by horizon — first days, registering/Tell Us Once, funeral, money/benefits, work/school, belongings/digital/anniversaries — with who-told log prompt, official GOV.UK/Death Notification Service/Citizens Advice signposts, tick progress saved device-only (`bcs-practical-checklist`), print/share/clear. Signposting only, not legal/financial advice; Dave to confirm local Harrow/Hillingdon detail. Placement: Get help and Resources cards, guided result/resume, search index. Assets `assets/plan.css`/`plan.js`, cache `20261229-12`.

Volunteer portal includes an “Practice handbook — practice handbook” dummy
training section: role-filtered fictional scenarios (14), searchable handbook chapters (15), theme filters and supervision reflection prompts
chapters, say/avoid wording, prior-art sources and Dave/trustee checks.
Scenario content is fetched only after Google verification from the portal
Worker; completion audit-logs counts only, never free text or real cases.

## QR poster generator (29 Dec 2026)

Volunteers portal only, authenticated and dummy: flyer-wave poster
with venue/group/language/destination, A4/A5 print, local QR
generation, audit-logged generate/print. See
`volunteer-portal-worker/README.md`.
Mobile menu: keep a discreet “Volunteers login” link at the very bottom of `.menu-foot` (after Call/Languages/Contact), styled smaller and quieter than the main menu actions. Shared stylesheet cache version for this change: `20261229-15`.
Homepage consolidation: one “Everything, gently in one place” section only. The language selector at the top is the language entry point — do not add a language bento card. Guided help is launched from the hero (and floating Get help); do not repeat Start here/showcase guided blocks, next-groups, Listen or Support-us sections below. The consolidated bento preserves routes to adults, children, groups/next sessions/map, Listen/transcript, My plan, Practical checklist, Support us/Donate, pathways, Your choices and Contact. My plan and Practical checklist are discoverable from More → Help & resources in the menu, the homepage bento, Get help hero actions and Resources. Shared stylesheet cache version: `20261229-16`.

## Portal revamp + PWA offline shell — 29 Dec 2026

Volunteers portal reorganised (Deft plan), backend unchanged: slim app
header (search, persistent “Practice handbook”, avatar menu holding signed-in
email, dummy badge, role preview, boundary line and sign out), five
destinations Today/Team/Calendar/Learn/More (desktop sidebar, mobile
bottom tab bar), one hash-routed view at a time with subnav chips, legacy
section hashes (e.g. `#board`, `#worried`) still route to their view.
Today dashboard: greeting, quick actions, next session, needs-attention
(swaps/polls/board), latest discussion, training, safeguarding card.
Board/discussion/swap/thanks composers sit behind “+” buttons. Global
portal search (button or Ctrl/Cmd+K) across people, board, discussions,
sessions, training, resources, policies, documents, contacts, Workspace.
Public header/footer hide while signed in (`body.portal-open`). Cache
`20261229-18`.

PWA offline shell: `manifest.webmanifest` (standalone, golden-sun
192/512/maskable icons, Get help/Groups/Languages/Volunteers shortcuts),
`sw.js` cache `bcs-prototype-20261229-18` precaching core guidance
(including My plan and practical checklist) plus shared assets; HTML
network-first, versioned assets cache-first, old caches deleted on
activate, updates wait for the visitor to choose Refresh. Same-origin
GET only — form submissions, portal API, Google sign-in and cross-origin
requests bypass the worker; no form answers or portal content cached;
CMS alias excluded; pages keep noindex. `offline.html` core-guidance
fallback with phone/hours, urgent routes and the
English-support/no-translators/bilingual-adult boundary.
`assets/pwa.js` registers the worker (`updateViaCache:'none'`, hourly
visibility update check), update/offline banners. Install is a discreet
“Install offline guide” entry in the mobile menu foot (injected by
`pwa.js`, before Volunteers login) — no install popup/banner; where
the browser gives no install prompt it explains Add to Home Screen /
Install app from the browser menu or Share button. Regeneration must preserve manifest/theme/apple-touch
tags and the pwa.js script on main pages and bump the SW cache version
with asset versions.


Portal navigation is one-panel routing: each destination opens an overview menu, then exactly one subsection panel with breadcrumb/back and active subnav; no stacked-section scrolling.

Licence guard: homepage hero and volunteer QR poster must use the generated translucent amber glass heart asset (`../improved-react/hands-heart-glass*.webp`), not the solid-heart `original-hands-heart-*` builder/live-style image whose licence outside 123 Reg is unproved.


## Practice handbook open sources (29 Dec 2026)

Volunteers portal Practice handbook (`#practice-handbook`, legacy `#worried`/`#steady-support` aliases) uses deterministic no-AI rehearsal: Prepare → Notice → Make sense → Stay with the person → Act within role → Record and escalate → Reflect and revisit, confidence calibration, fact/inference/unknown/protective cue sorting, phrase lab, record/SBAR lab, micro-drills, role pathways, open-source register/attribution and link-only external shelf. Dummy data only; Dave/trustee safeguarding checks before real use.
