# Native forms branch

This branch replaces the public Google Forms embeds for Contact, Child
referral, Feedback and Training enquiry with native Bereavement Care forms.
The visitor stays on the website, with no Google sign-in prompt, no
save-progress prompt and no Google branding in the form surface.

Volunteer and Membership are intentionally excluded. The improved twin has no
rendered volunteer or membership `FormConfig` to replace, so inventing fields
or pages would be a Dave decision, not a forms migration.

## Architecture

- `react/src/forms/NativeForm.tsx` renders the existing form config as an
  accessible native form, preserving labels, options, required state and
  locked consent wording.
- `react/src/lib/native-forms.ts` contains endpoint validation, client
  validation, payload construction and submission logic.
- `react/src/forms/native-forms.css` contains isolated form styling so the
  branch does not need to fight Dave's homepage CSS changes.
- `forms-backend/apps-script/Code.gs` is the charity-owned backend. It
  validates against fixed allowlists and emails answers to
  `admin@bereavementcareandsupport.co.uk`.
- `forms-backend/apps-script/README.md` is the Dave/Beans deployment and
  proof runbook.

The public charity endpoint is committed in `react/.env.production` as
`VITE_BCS_FORMS_ENDPOINT`, so a normal production build cannot silently omit
it. It is not a secret: Vite bakes it into the browser bundle by design.
Output validation fails if the main bundle does not contain the endpoint.

It is not CMS-editable. A stale CMS document therefore cannot redirect
answers to another destination. If the endpoint is absent or invalid in a
non-production build, the native form preserves typed answers on a failed
submit attempt and offers the existing charity Google Form as a fallback link
rather than an embed.

## Charity Workspace proof with Jon's email first

Jon has charity Workspace admin access, so the primary route is to deploy the
Apps Script in the charity Workspace, temporarily set the script property
`BCS_FORMS_TEST_RECIPIENT` to Jon's email, and submit obvious fake TEST data
only while proving each form behaves and email arrives. Test emails are
marked `[TEST]` in the subject and `*** TEST MODE — TEST RECIPIENT OVERRIDE ***`
in the body. Jon's email is not hard-coded in the repository.

After that mechanics proof, remove `BCS_FORMS_TEST_RECIPIENT` so production
answers go to `admin@bereavementcareandsupport.co.uk`, repeat one TEST
submission per form, have Dave or the office confirm admin inbox arrival,
delete the TEST emails, and only then remove checking wording or merge/publish
for that form. A personal-account sandbox is optional only and is not the
main route.

## Proof state

This branch does not prove the forms work. Proof requires Dave or the office
to confirm admin inbox arrival for an obvious TEST submission from each form,
as described in the Apps Script runbook. Until then:

- checking wording stays;
- the utility bar still says forms are checking;
- Google Form fallback links stay;
- no form should be described as switch-ready.

After proof, remove checking wording form by form and record who confirmed
inbox arrival, the date and the confirmation reference. Do not record test
answers.

## Merge notes

This branch is source-only. It deliberately does not commit rebuilt
`improved-react/` assets or prerendered HTML, because Dave and Beans are
changing main frequently and generated bundles would clash. After merging,
rebuild the React site with `VITE_BCS_FORMS_ENDPOINT` set to the charity Apps
Script `/exec` URL, run the full test suite, and verify phone and desktop
before publishing through the normal Dave-approved route.

Existing-file edits are limited to form routing/guards and tests:
`Interactive.tsx`, `types.ts`, `public-page.ts`, `main.tsx`, content
extraction/validation, public-render/output tests, Admin forms wording, and
the CMS Worker form normaliser. Homepage order, banner, header, logo and
content JSON are not hand-edited.
