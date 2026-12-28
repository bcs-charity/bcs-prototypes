import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.resolve(root, '../dist-server/entry-server.js');
if (!fs.existsSync(bundle)) {
  console.error('test-native-forms: dist-server/entry-server.js missing — run npm run build first');
  process.exit(1);
}
const {
  NATIVE_FORM_IDS,
  buildNativeFormPayload,
  normalizeFormConfig,
  renderPage,
  submitNativeForm,
  validateNativeFormValues,
  validateNativeFormsEndpoint,
} = await import(bundle);

const pageData = (slug) => JSON.parse(
  fs.readFileSync(path.resolve(root, `../src/content/page-data/${slug}.json`), 'utf8'),
);
const formPages = {
  contact: 'contact-us-1',
  referral: 'visits-and-referrals',
  feedback: 'bereavement-feedback-1',
  training: 'training',
};
const forms = {};
for (const [id, slug] of Object.entries(formPages)) {
  const page = pageData(slug);
  const form = page.forms.find((candidate) => candidate.id === id);
  assert.ok(form, `${id} form config missing on ${slug}`);
  forms[id] = normalizeFormConfig(form);
  assert.equal(forms[id].mode, 'native', `${id} must normalise to native`);
  assert.equal(forms[id].proofPending, false, `${id} proof must be complete`);
  assert.match(forms[id].googleFormUrl, /^https:\/\/docs\.google\.com\/forms\//, `${id} fallback link missing`);
  const html = renderPage(page);
  assert.ok(html.includes(`data-native-form="${id}"`), `${id} native form did not render`);
  assert.ok(!html.includes('?embedded=true'), `${id} Google embed returned`);
  assert.ok(!/<iframe[^>]+docs\.google\.com\/forms/i.test(html), `${id} Google iframe returned`);
  assert.ok(html.includes('sent to Bereavement Care only when you press Submit'), `${id} native notice missing`);
  assert.ok(!html.includes('Checking version'), `${id} stale checking wording present`);
}
assert.deepEqual([...NATIVE_FORM_IDS], ['contact', 'referral', 'feedback', 'training']);

const validEndpoint = 'https://script.google.com/macros/s/AKfycTestDeployment123/exec';
assert.equal(validateNativeFormsEndpoint(validEndpoint), validEndpoint);
assert.equal(validateNativeFormsEndpoint(''), null);
assert.equal(validateNativeFormsEndpoint('http://script.google.com/macros/s/ABC/exec'), null);
assert.equal(validateNativeFormsEndpoint('https://example.com/macros/s/ABC/exec'), null);
assert.equal(validateNativeFormsEndpoint('https://script.google.com/home/projects/ABC/edit'), null);
assert.equal(validateNativeFormsEndpoint(`${validEndpoint}?next=evil`), null);

const validValues = {
  contact: { Name: 'Test Person', Email: 'test@example.org', Phone: '020 0000 0000', Message: 'TEST — please delete' },
  referral: {
    ReferrerName: 'Test Referrer', ReferrerEmail: 'referrer@example.org', ReferrerPhone: '',
    Role: 'Teacher', ChildFirstName: 'Test', ChildAge: '9', WhoDied: '', Needs: 'TEST — please delete', Consent: 'on',
  },
  feedback: {
    SupportType: 'One to one by telephone', Overall: 'Very helpful', FirstContact: 'Satisfied',
    Detail: 'TEST — please delete', Listening: 'Well', Recommend: 'Probably',
    Impact: 'They were helpful', WebsiteRating: '5', Suggestions: '', Experience: '',
  },
  training: {
    Name: 'Test Person', Email: 'training@example.org', Phone: '',
    Course: 'Children & Grief Course', Organisation: 'Test School', Message: 'TEST — please delete',
  },
};

for (const id of NATIVE_FORM_IDS) {
  assert.deepEqual(validateNativeFormValues(forms[id], validValues[id]), {}, `${id} valid values rejected`);
}
assert.ok(validateNativeFormValues(forms.contact, { ...validValues.contact, Name: '' }).Name);
assert.ok(validateNativeFormValues(forms.contact, { ...validValues.contact, Email: 'not-an-email' }).Email);
assert.ok(validateNativeFormValues(forms.referral, { ...validValues.referral, Consent: '' }).Consent);
assert.ok(validateNativeFormValues(forms.training, { ...validValues.training, Course: 'Please choose…' }).Course);
assert.ok(validateNativeFormValues(forms.feedback, { ...validValues.feedback, Overall: 'Invented' }).Overall);

const startedAt = new Date('2026-12-27T22:00:00.000Z');
const submittedAt = new Date('2026-12-27T22:00:10.000Z');
const payloads = {};
for (const id of NATIVE_FORM_IDS) {
  payloads[id] = buildNativeFormPayload({
    form: forms[id],
    values: validValues[id],
    page: `/${formPages[id]}.html`,
    startedAt,
    submittedAt,
    honeypot: '',
  });
  assert.equal(payloads[id].formId, id);
  assert.equal(payloads[id].answers.length, forms[id].fields.length + (id === 'feedback' ? 0 : id === 'training' ? 5 : 6));
  assert.equal(payloads[id].metadata.elapsedMs, 10000);
}
assert.equal(payloads.contact.replyTo, 'test@example.org');
assert.equal(payloads.referral.replyTo, 'referrer@example.org');
assert.equal(payloads.feedback.replyTo, '');

let fetchCall;
const success = await submitNativeForm({
  endpoint: validEndpoint,
  payload: payloads.contact,
  fetchImpl: async (url, init) => {
    fetchCall = { url, init };
    return new Response(JSON.stringify({ ok: true, reference: 'BCS-20261227-TEST01' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  },
});
assert.equal(success.reference, 'BCS-20261227-TEST01');
assert.equal(fetchCall.url, validEndpoint);
assert.equal(fetchCall.init.headers['Content-Type'], 'text/plain;charset=utf-8');
assert.equal(JSON.parse(fetchCall.init.body).formId, 'contact');

const preservedValues = { ...validValues.contact };
await assert.rejects(
  submitNativeForm({
    endpoint: validEndpoint,
    payload: payloads.contact,
    fetchImpl: async () => new Response('<html>not json</html>', { status: 200 }),
  }),
  /could not confirm/i,
);
assert.deepEqual(preservedValues, validValues.contact, 'failure must not mutate typed answers');
await assert.rejects(
  submitNativeForm({
    endpoint: validEndpoint,
    payload: payloads.contact,
    fetchImpl: async () => new Response(JSON.stringify({ ok: false, error: 'Nope.' }), { status: 400 }),
  }),
  /Nope/,
);

const nativeSource = fs.readFileSync(path.resolve(root, '../src/forms/NativeForm.tsx'), 'utf8');
assert.ok(!nativeSource.includes('localStorage'), 'native form must not store answers');
assert.ok(!nativeSource.includes('.reset()'), 'native form must preserve answers on failure');
assert.ok(nativeSource.includes('data-native-form'), 'native form marker missing');

const urduPayload = buildNativeFormPayload({ form: forms.contact, values: { ...validValues.contact, Name: 'ٹیسٹ', LanguageUsedForForm: 'ur', BilingualAdult: 'yes', SafeContact: 'text', VoicemailSafe: 'voicemail-no' }, page: '/contact-us-1.html', startedAt, submittedAt, honeypot: '', language: 'ur' });
assert.equal(urduPayload.metadata.language, 'ur');
assert.equal(urduPayload.metadata.answerScripts.Name, 'Arabic');
assert.ok(validateNativeFormValues(forms.contact, {}, 'ur').Name.includes('ضروری'));

// Backend pure logic, loaded without sending email.
const backendPath = path.resolve(root, '../../forms-backend/apps-script/Code.gs');
const backendSource = fs.readFileSync(backendPath, 'utf8');
new vm.Script(backendSource, { filename: 'Code.gs' }); // syntax check
const backendModule = { exports: {} };
const backendContext = vm.createContext({
  module: backendModule,
  exports: backendModule.exports,
  console,
  Utilities: {
    formatDate: () => '20261227',
    getUuid: () => 'test01-0000-0000-0000-000000000000',
  },
});
vm.runInContext(backendSource, backendContext, { filename: 'Code.gs' });
const backend = backendModule.exports;

for (const id of NATIVE_FORM_IDS) {
  const checked = backend.bcsValidatePayload_(structuredClone(payloads[id]));
  assert.equal(checked.ok, true, `${id} backend rejected valid payload: ${checked.error || ''}`);
  assert.equal(checked.value.answers.length, payloads[id].answers.length);
}

const unknown = structuredClone(payloads.contact);
unknown.answers.push({ name: 'Injected', label: 'Injected', value: 'x', displayValue: 'x' });
assert.equal(backend.bcsValidatePayload_(unknown).ok, false, 'unknown answer accepted');

const oversized = structuredClone(payloads.contact);
oversized.answers.find((answer) => answer.name === 'Message').value = 'x'.repeat(5001);
assert.equal(backend.bcsValidatePayload_(oversized).ok, false, 'oversized answer accepted');

const honeypot = structuredClone(payloads.contact);
honeypot.metadata.honeypot = 'spam';
assert.equal(backend.bcsValidatePayload_(honeypot).ok, false, 'honeypot accepted');

const tooFast = structuredClone(payloads.contact);
tooFast.metadata.elapsedMs = 10;
assert.equal(backend.bcsValidatePayload_(tooFast).ok, false, 'too-fast submission accepted');

const headerInjection = structuredClone(payloads.contact);
headerInjection.replyTo = 'test@example.org\r\nBcc: victim@example.org';
assert.equal(backend.bcsValidatePayload_(headerInjection).ok, false, 'header injection accepted');
assert.equal(backend.bcsSanitiseHeader_('Hello\r\nBcc: victim@example.org'), 'Hello Bcc: victim@example.org');

const referralChecked = backend.bcsValidatePayload_(structuredClone(payloads.referral));
const referralEmail = backend.bcsComposeEmail_(referralChecked.value, 'BCS-20261227-TEST01');
assert.match(referralEmail.subject, /^\[Safeguarding\] Website Child referral form/);
assert.ok(!referralEmail.subject.includes('Test'), 'child details leaked into subject');
assert.ok(referralEmail.body.includes("Child's first name:\nTest"), 'referral answer missing from email');
assert.ok(referralEmail.body.includes('Reply to: referrer@example.org'), 'reply-to missing from email body');

const contactChecked = backend.bcsValidatePayload_(structuredClone(payloads.contact));
const contactEmail = backend.bcsComposeEmail_(contactChecked.value, 'BCS-20261227-TEST02');
assert.ok(contactEmail.body.includes('Message:\nTEST — please delete'), 'contact answer missing from email');
assert.equal(contactChecked.value.replyTo, 'test@example.org');


// Charity deployment test-recipient override: Jon can receive TEST email
// first without hard-coding his email. Removing it defaults to admin@.
const testRouting = backend.bcsRecipientFromProperties_((name) =>
  name === 'BCS_FORMS_TEST_RECIPIENT' ? 'jon-test@example.org' : null);
assert.deepEqual(
  { recipient: testRouting.recipient, testMode: testRouting.testMode },
  { recipient: 'jon-test@example.org', testMode: true },
);
const productionRouting = backend.bcsRecipientFromProperties_(() => null);
assert.deepEqual(
  { recipient: productionRouting.recipient, testMode: productionRouting.testMode },
  { recipient: 'admin@bereavementcareandsupport.co.uk', testMode: false },
);
assert.throws(
  () => backend.bcsRecipientFromProperties_((name) =>
    name === 'BCS_FORMS_TEST_RECIPIENT' ? 'not-an-email' : null),
  /test form recipient/i,
);
const testEmail = backend.bcsComposeEmail_(referralChecked.value, 'BCS-20261227-TEST03', true);
assert.match(testEmail.subject, /^\[TEST\] \[Safeguarding\] Website Child referral form/);
assert.ok(testEmail.body.startsWith('*** TEST MODE — TEST RECIPIENT OVERRIDE ***'));
assert.ok(testEmail.body.includes('Do not use test mode for real bereaved submissions.'));
assert.ok(!backendSource.includes('jon-test@example.org'), 'test email must not be hard-coded in backend');

console.log('Native forms tests passed: frontend logic, endpoint guard, payloads, backend validation and email composition');

const urduChecked = backend.bcsValidatePayload_(structuredClone(urduPayload));
assert.equal(urduChecked.ok, true, urduChecked.error || '');
const urduEmail = backend.bcsComposeEmail_(urduChecked.value, 'BCS-TEST', false);
assert.ok(urduEmail.body.includes('Language used for form: Urdu (ur)'));
assert.ok(urduEmail.body.includes('Language you are using for this form:\nUrdu (ur)'));
assert.ok(!urduEmail.body.toLowerCase().includes('preferred language'));
const legacyPayload = structuredClone(urduPayload); legacyPayload.answers = legacyPayload.answers.map((a) => a.name === 'LanguageUsedForForm' ? { ...a, name: 'PreferredLanguage', label: 'Preferred language' } : a); const legacyChecked = backend.bcsValidatePayload_(legacyPayload); assert.equal(legacyChecked.ok, true, legacyChecked.error || ''); assert.ok(legacyChecked.value.answers.some((a) => a.name === 'LanguageUsedForForm' && a.label === 'Language you are using for this form')); assert.ok(!legacyChecked.value.answers.some((a) => a.name === 'PreferredLanguage'));
const legacyFrontendPayload = buildNativeFormPayload({ form: forms.contact, values: { ...validValues.contact, PreferredLanguage: 'pl' }, page: '/contact-us-1.html', startedAt, submittedAt, honeypot: '', language: 'pl' }); assert.equal(legacyFrontendPayload.answers.find((a) => a.name === 'LanguageUsedForForm')?.value, 'pl');
assert.ok(urduEmail.body.includes('Answer scripts:'));
console.log('Language shell test passed: Urdu payload, script detection, localized validation, office annotation');
