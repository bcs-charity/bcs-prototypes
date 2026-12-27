# Bereavement Care native forms backend

This Google Apps Script web app receives the native website forms and emails
the answers to `admin@bereavementcareandsupport.co.uk`. It is designed to be
owned by the charity Google Workspace account. Do not deploy it from a
personal account, and do not put real answers in a personal inbox, Sheet or
Drive.

The website forms are not proved until Dave or the office confirms that a
test message for each form arrived in the admin inbox. Keep the checking
wording on the website until that proof exists.

## What it does

- Accepts Contact, Child referral, Feedback and Training enquiry submissions.
- Rejects unknown forms, unknown or duplicate answers, missing required
  answers, invalid email addresses, invalid choices, oversized answers,
  honeypot submissions and submissions completed implausibly quickly.
- Sends one plain-text email containing every answer in order.
- Sets the visitor's email address as Reply-To when the form collected one.
- Marks child referral email subjects with `[Safeguarding]`, without putting
  a child's details in the subject.
- Returns a confirmation reference only after the email send call succeeds.
- Does not log answers to a Sheet by default.

Volunteer and Membership are not included because the improved twin has no
rendered volunteer or membership form config to replace. They need a separate
Dave decision about fields, destination and handling before a native form is
invented for them.

## Charity Workspace test route using Jon's email first

Jon has charity Workspace admin access, so the main proof route is not a
separate personal sandbox. Deploy the Apps Script in the charity Workspace
from the start, but temporarily route TEST submissions to Jon while proving
that a form behaves and email arrives. Only after that mechanics proof should
the recipient be changed to the admin inbox and retested.

1. Deploy the script in the charity Workspace as described below. Name it
   clearly, for example `Bereavement Care native forms`.
2. In that charity project, open **Project Settings → Script Properties**
   and add:

   ```text
   BCS_FORMS_TEST_RECIPIENT = Jon's email address
   ```

   Jon pastes his own email address there. It is deliberately not hard-coded
   in committed code.
3. Point an isolated preview, or a Dave-approved checking build, at the
   charity deployment `/exec` URL using `VITE_BCS_FORMS_ENDPOINT`.
4. Submit obvious fake TEST data only, such as `TEST — please delete`. Never
   use a real bereaved person's details, a real child's details or a real
   referral while the test recipient override is set.
5. Confirm each TEST email arrives in Jon's inbox. The subject starts with
   `[TEST]`, child referral tests start with `[TEST] [Safeguarding]`, and the
   body starts with `*** TEST MODE — TEST RECIPIENT OVERRIDE ***`. This proves the
   frontend, charity script deployment and email mechanics without involving
   the admin inbox yet.
6. Delete the TEST emails from Jon's inbox after proof.
7. Remove `BCS_FORMS_TEST_RECIPIENT` from the charity project script
   properties. With no test override and no `RECIPIENT_EMAIL` override, the
   script sends to `admin@bereavementcareandsupport.co.uk`.
8. Repeat one obvious TEST submission per form and have Dave or the office
   confirm arrival in the admin inbox, as described in the proof section
   below. Delete those TEST emails too.
9. Only after admin inbox proof for a form should its checking wording be
   removed or the branch merged/published for that form.

A separate personal-account sandbox remains optional if Jon wants an even
more isolated mechanics check, but it is not the main route and it does not
prove charity ownership or admin inbox arrival.

## Deploy in the charity Workspace

1. Sign in to the charity Google Workspace account that should own the form
   backend. Use the charity account, not a personal account.
2. Open Google Apps Script and create a new project named
   `Bereavement Care native forms`.
3. Replace the default code with `Code.gs` from this folder.
4. In Project Settings, enable “Show appsscript.json manifest file in editor”
   if needed, then replace the manifest with `appsscript.json` from this
   folder.
5. Save the project.
6. Choose **Deploy → New deployment → Web app**.
7. Set **Execute as** to the charity account deploying the script.
8. Set **Who has access** to **Anyone**. This is required so a bereaved
   visitor does not need a Google account or sign-in prompt. The script still
   validates every submission and only emails the fixed charity recipient.
9. Deploy and authorise the requested permissions. The script needs to send
   email as the charity account. Spreadsheet permission is present only for
   the optional Sheet log described below; leave that log off unless Dave
   deliberately enables it.
10. Copy the web app URL ending in `/exec`. Do not copy the editor URL and do
    not use a `/dev` test URL on the public website.
11. Before connecting a checking build, set `BCS_FORMS_TEST_RECIPIENT` to
    Jon's email for the TEST-only mechanics proof above. Remove that property
    before admin inbox proof and production use.

## Connect the website

The endpoint is build-time configuration so a stale CMS document cannot
redirect answers. Set this environment variable for the React build:

```text
VITE_BCS_FORMS_ENDPOINT=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
```

Replace `DEPLOYMENT_ID` with the real deployment id from the `/exec` URL.
The frontend rejects non-HTTPS URLs, non-Apps-Script hosts, editor URLs and
URLs with query strings. Rebuild and deploy the improved twin only through
the normal Dave-approved route. Do not merge or publish the native-forms
branch merely because the endpoint exists; complete the proof below first.

## Prove each form before removing checking wording

Use obvious test wording such as `TEST — please delete` in a message field.
Do not use a real child's details for a referral test.

For each form — Contact, Child referral, Feedback and Training enquiry:

1. Open the improved-twin page in a signed-out/private browser window.
2. Submit one obvious TEST message.
3. Confirm the website shows a confirmation reference.
4. Dave or the office checks `admin@bereavementcareandsupport.co.uk` and
   confirms the email arrived with all answers in order.
5. Confirm Reply-To is the test sender's email address where the form
   collected one. Feedback has no email field, so it has no Reply-To.
6. For Child referral, confirm the subject starts with `[Safeguarding]` and
   contains no child details.
7. Delete the TEST email from the admin inbox after proof. If optional Sheet
   logging was enabled for the test, delete the TEST row too.
8. Record the date, form, confirmation reference and who confirmed inbox
   arrival in the project current-state notes. Do not record the answers.

Only after a form passes should its checking wording be removed. Remove it
form by form, not all at once. If one form fails, leave its checking wording
and fallback link in place and investigate that form separately.

## Script properties

Optional properties can be set in Apps Script Project Settings → Script
Properties:

- `RECIPIENT_EMAIL`: overrides the default admin recipient. Leave unset for
  normal use so answers go to `admin@bereavementcareandsupport.co.uk`.
- `BCS_FORMS_TEST_RECIPIENT`: temporary TEST recipient in the charity
  deployment, normally Jon's email while proving mechanics. When set, every
  email is unmistakably marked `[TEST]` and sent there instead of admin@.
  Remove it before production use so answers go to
  `admin@bereavementcareandsupport.co.uk`, then retest admin inbox arrival.
  Never use it for real bereaved submissions.
- `RATE_LIMIT_PER_HOUR`: best-effort submissions per hour for the same form
  and email address. Default `10`; set `0` to disable. Apps Script cache is
  not a hard security boundary.
- `ENABLE_SHEET_LOG`: leave unset or set to `false` for email-only handling.
  Set to `true` only if Dave has decided retention, access and deletion for a
  restricted charity Sheet.
- `SHEET_ID`: required only if Sheet logging is enabled. The Sheet must live
  in the charity Workspace with access limited to Dave and named
  office/safeguarding people. Jon must not have access to real responses.

## Limits and honest caveats

- Apps Script cannot reliably prove which website sent a request. The script
  therefore trusts no client-supplied recipient, form label or field label;
  it uses fixed allowlists and fixed charity routing.
- The honeypot, minimum completion time and rate limit reduce casual spam.
  They are not a CAPTCHA and will not stop a determined attacker. If spam
  becomes a real problem, add a proper challenge or move the endpoint behind
  a charity-owned service with stronger abuse controls.
- Email delivery to the admin inbox still needs human confirmation. A
  website confirmation reference means Apps Script accepted the submission
  and its send call succeeded; it is not, by itself, proof that the office
  saw the email.
- The admin inbox is the record by default. Dave and the trustees still own
  retention, forwarding, mailbox access and safeguarding handling decisions.

## Rollback

If native forms misbehave, unset `VITE_BCS_FORMS_ENDPOINT`, rebuild, and the
website returns to honest checking mode with fallback Google Form links rather
than embeds. The existing charity Google Forms remain the fallback until Dave
decides they are no longer needed. Do not delete the Apps Script project or
Google Forms during rollback; first preserve evidence of what failed, then
decide with Dave.
