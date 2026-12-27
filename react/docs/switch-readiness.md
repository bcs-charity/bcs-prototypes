# Improved twin — switch readiness, ownership and succession

Prepared 26 Dec 2026 from Dave's checklist. This is a trial-first plan.
Nothing here authorises a live switch, DNS change, form launch or builder
cancellation. Dave decides if and when each stage happens.

## Done in the improved twin

- Homepage seasonal Christmas opening-times panels removed, including the
  "return your call the same day" promise. The filter is applied in content
  extraction, public-page normalisation and the CMS worker, so an old CMS
  document or stale browser snapshot cannot reintroduce those panels.
  Evergreen Christmas articles remain available through Blog/Resources.
- Duplicate footer-like trust strip removed. Every real page now has exactly
  one site footer; output validation enforces that.
- Every built page is link-checked by `npm test`: internal pages/assets,
  anchors, redirect stubs and external URL syntax. Live external destinations
  still need a browser/HTTP pass before a switch because third-party pages can
  move without any repository change.
- Old Google-found and clean addresses use the parity twin's proven redirect
  map. Static redirect stubs cover legacy `.html` aliases, and `404.html`
  carries the same map for clean paths when the improved twin is served at a
  domain root. Redirects preserve query string and hash.

## Forms — routed for checking, not yet fully proved

Dave approved creation of four charity Workspace Google Forms: Contact, Child
referral, Feedback and Training enquiry. Beans reported anyone with the link
can respond without sign-in, email collection and response summaries are off,
new-response notifications are on, test responses arrived and were deleted,
and Jon has no response access.

Those four forms are now routed form-by-form into the improved twin as
embedded charity Google Forms with direct-link fallbacks. Stale CMS/local
copies are canonicalised so an old simulated configuration or wrong URL cannot
override the charity route. Volunteer and membership remain simulated.

Two checks are not yet proved:

1. Signed-out submission: Beans' tests used a browser signed in to the charity
   account, although the forms are set to anyone with the link.
2. Notification arrival: notifications are switched on, but arrival in the
   notification inbox was not inspected.

Until both are confirmed for each form, demonstration/checking wording stays
on the public pages, visitors are told not to rely on the forms for urgent or
time-sensitive messages, and no form is treated as fully proved or switch-ready.
Retention, spam handling, office/safeguarding routing and privacy wording
remain Dave/charity decisions. Real responses stay in the charity Workspace;
Jon must not view them.

## Domain and email protection

The domain and email stay with 123 Reg unless Dave separately decides
otherwise. A website switch must change website records only:

1. Export/screenshot the complete DNS zone first and record every record.
2. Never touch MX, SPF, DKIM, DMARC, verification TXT or email autodiscover
   records during a website switch.
3. Lower website-record TTL in advance if 123 Reg allows it.
4. Change only the agreed website A/AAAA/CNAME records for the trial host.
5. Keep the 123 Reg builder and current live site intact as rollback.
6. Test website, email sending/receiving, forms, CMS, languages and phone
   journeys immediately after the trial change.
7. Rollback is restoring the recorded website DNS values only. Do not cancel
   the builder, domain or email during trial.

## Hosting ownership and succession

Current state:

- Source code: charity GitHub organisation `bcs-charity`, repositories `bcs`
  and `bcs-prototypes`. Dave's GitHub co-owner invite acceptance still needs
  confirming; at least two trusted charity people should hold owner access.
- Trial website: GitHub Pages from `bcs-charity/bcs-prototypes`.
- CMS API/media: Cloudflare Worker `bcs-improved-cms-api`, D1
  `bcs-improved-cms`, R2 `bcs-improved-cms-media`, currently in Jon's
  Cloudflare account as a placeholder. Before a permanent switch, recreate or
  transfer these under a charity-owned Cloudflare account, export D1/R2,
  redeploy the worker from this repository, and prove publish/rollback there.
- CMS editors: Google sign-in allowlist for Jon and Dave's personal/charity
  accounts, enforced server-side. Add/remove editors only by an agreed
  charity process; safeguarding/crisis/consent content remains locked.
- Google Workspace/forms: Dave is super admin; restricted form ownership and
  recovery must sit with the charity, not Jon.
- Domain/email/builder: 123 Reg under Dave/charity control; keep recovery
  details and renewal ownership documented outside this repository.

Succession rule: no single person should be the only holder of GitHub,
Cloudflare, Google Workspace, domain/DNS or form-response access. Record
named deputies and recovery routes in the charity's own secure records, never
passwords or tokens in Git.

## Dave/Jon editing and publishing test

Use a low-risk page such as FAQs. Do not publish the existing homepage or
Background drafts during this test.

1. Dave signs in to the CMS on his phone with his approved Google account.
2. Open FAQs, tap a section, make a clearly temporary wording change.
3. Confirm the draft autosaves and the public FAQ page does not change yet.
4. Use View changes, check only the intended change is listed, then Publish.
5. Open the public FAQ page and confirm the change appears.
6. Open History and roll back to the previous revision.
7. Confirm the public page returns to the original wording.
8. Repeat the sign-in/open/preview check on desktop.
9. Open Safeguarding and confirm it is locked/read-only.
10. Add a harmless test photo only if Dave wants media tested; alt text is
    required. Delete the test media afterwards.

Pass means Dave can complete the journey without Jon driving, the public page
changes only on publish, rollback restores it, and locked content cannot be
edited. Record date, device, page, revisions and any point Dave found unclear.

## Trial-first sequence

1. Signed-out submission and notification arrival proved for each routed form; checking wording removed only then.
2. Dave/Jon editing test passed.
3. External-link live pass and phone/desktop journey pass.
4. Trial host/DNS change with email records untouched and rollback ready.
5. Monitor and compare against the live site.
6. Live switch only after Dave/trustee approval.
7. Builder cancellation only much later, after exports and a settled period.
