# BCS improved React prototype + CMS

Separate prototype only. The preserved parity twin and live 123 Reg site are untouched. Beans/Dave are not told until Jon has polished and approved this prototype.

## Routes

- Public prototype: `../improved-react/index.html` after build (GitHub Pages: `/bcs-prototypes/improved-react/`)
- CMS: `../improved-react/admin.html`
- HTML fallback remains at `../improved/` until Jon approves replacing it.

## Build

```bash
npm install
npm run build
npm run typecheck
npm run lint
npm test
```

`npm run build` extracts structured content from `../improved/*.html`, typechecks, builds the Vite client, builds the SSR entry, and prerenders all 48 pages plus `admin.html` into `../improved-react/`.

## CMS gate

The CMS reuses the Possible pattern: Google Identity Services sign-in, verified server-side by the existing `bcs-possible2-api` Worker `/api/auth/me`. The client allowlist matches the Worker: Jon plus Dave's personal and charity Google accounts. Dave has not been notified; access is ready for Jon to share when he chooses. The static prototype content itself is not secret, and the CMS contains no secrets or real form responses.

Edits are stored in the browser (`localStorage`) as drafts and published prototype snapshots. Publish therefore changes only that browser's React prototype view, with undo/history/audit/export. It does not publish to GitHub, the twin, or the live site. Audit event codes (action/collection/role only, no content or personal data) may be sent to the existing Possible Worker CMS event endpoint.

## Content model

Typed in `src/content/types.ts`:

- `PageContent`: slug/file/title/description/H1/kind/status/review date, typed blocks, forms, media.
- `ContentBlock`: hero, rich text, journey cards, crisis, form, media, media/resource/language grids; locked flag and review status.
- `FormConfig`: fields, labels, required state, options, simulated mode, null endpoint, locked notice/fields.
- `NavItem`: top-level links and grouped mega-menu links.
- `LanguageContent`: code, native/English names, draft status, portal URL, locked English-service notice.
- `CmsState`: draft/published pages, navigation, languages, forms, history snapshots, audit events.

Safeguarding, crisis, consent and privacy blocks/fields are locked in the editor. The CMS records an approval request instead of allowing direct editing.

## Future production path

Keep Dave's editing simple: named accounts, roles (Dave/admin publish; office/trustee propose), server-side draft/preview/publish with version history and undo, media library with required alt text, scheduled expiry/review dates, and a publish broker that commits structured content to the charity repo. Real form responses must remain in charity-owned restricted systems, never in this CMS or Jon's accounts.

## Checking needed — 29 Dec 2026

Children/young-people scope was aligned to the specialist wording: children aged 5 to 17 and young people aged 18 to 25. Office hours remain Monday, Wednesday and Thursday, 9am to 3pm. Listen transcripts were cleaned against public/live information, use generic Question/Answer labels, and are linked beside Listen audio. Dave checking is still needed for final transcript wording and service-scope facts; he can change them later.


## Content/signposting logical fixes — 29 Dec 2026, Dave checking needed

Jon authorised logical fixes, Dave paused pushes. Past 16 Dec 2026 Carol Singing removed from Future/Upcoming events (history retained in Previous Events); employee portrait placeholder wording hidden; callback wording now states usually within two working days and office days Monday/Wednesday/Thursday 9am–3pm; easyfundraising cause `bcharrow` restored on Donate/Join pages after cause verified live in audit/search; leaflet and document downloads self-hosted from charity assets instead of builder CDN/parity hostname where licence-safe; privacy policy draft update covers native forms to admin@ via charity Apps Script, language-used/safe-contact metadata, browser language memory and restricted CMS editors. Founding wording aligned to founded 1981 (book title 1980–2025 retained as title) and children scope 5 to 17 / young people 18 to 25. Dave/office checking still needed for callback practice, easyfundraising account ownership/branding, privacy draft approval, founding/book dates, trustees/prices/ownership/fees — none invented.
