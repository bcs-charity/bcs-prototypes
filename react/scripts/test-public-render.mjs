import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Regression: a text section added in the CMS published to the server and
// appeared in history, but did not render on the public FAQ page. The
// public copy must render new block ids/types, wrap bare CMS text HTML in
// the section shell, and never drop a block for an unknown type or a
// duplicate id. Requires `npm run build` first (dist-server bundle).
const root = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.resolve(root, '../dist-server/entry-server.js');
if (!fs.existsSync(bundle)) {
  console.error('test-public-render: dist-server/entry-server.js missing — run npm run build first');
  process.exit(1);
}
const { renderPage, normalizeFormConfig, normalizePublishedPage, balanceHtmlFragment } = await import(bundle);
const home = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/index.json'), 'utf8'));
const faqs = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/faqs.json'), 'utf8'));

const published = structuredClone(faqs);
published.blocks.push({
  id: 'faqs-block-1735000000000',
  type: 'richText',
  html: '<h2>CMS new section marker</h2><p>Added in the CMS and published.</p>',
  locked: false,
  reviewStatus: 'needs-approval',
});
// Unknown type + duplicate id must still render, not vanish.
published.blocks.push({
  id: 'faqs-block-1735000000000',
  type: 'text',
  html: '<p>Unknown-type section marker.</p>',
  locked: false,
  reviewStatus: 'needs-approval',
});

published.blocks.push({ id:'legacy-christmas', type:'richText', html:'<img src="assets/christmas-robins.jpg" alt="Christmas tree with five robins in the snow">', locked:false, reviewStatus:'approved' });
published.media = [{ src:'assets/christmas-robins.jpg', alt:'Christmas tree with five robins in the snow' }];
const normalized = normalizePublishedPage(published, 'faqs');
if (!normalized) { console.error('normalizePublishedPage rejected the published FAQ doc'); process.exit(1); }
const ids = normalized.blocks.map((block) => block.id);
if (new Set(ids).size !== ids.length) { console.error(`duplicate block ids after normalise: ${ids.join(',')}`); process.exit(1); }
if (normalized.blocks.at(-1).type !== 'richText') { console.error('unknown block type not normalised to richText'); process.exit(1); }
if (normalizePublishedPage(published, 'index') !== null) { console.error('slug mismatch must be rejected'); process.exit(1); }

const html = renderPage(normalized);
for (const required of [
  'CMS new section marker',
  'Added in the CMS and published.',
  'Unknown-type section marker.',
  'data-block-id="faqs-block-1735000000000"',
  '<section class="band"><div class="wrap"><h2>CMS new section marker</h2>',
]) {
  if (!html.includes(required)) { console.error(`public render missing: ${required}`); process.exit(1); }
}
if (JSON.stringify(normalized).includes('assets/christmas-robins.jpg')) { console.error('legacy Christmas asset not purged by normaliser'); process.exit(1); }
if (!JSON.stringify(normalized).includes('christmas-card-robins.jpg')) { console.error('generated Christmas asset missing after purge'); process.exit(1); }
console.log('Public render test passed: newly added CMS text section renders on FAQ; legacy Christmas asset purged');

const homePublished = structuredClone(home);
const languageBlock = homePublished.blocks.find((block) => block.type === 'languageGrid');
homePublished.blocks = homePublished.blocks.filter((block) => block !== languageBlock);
homePublished.blocks.splice(2, 0, languageBlock);
homePublished.blocks[0].html = homePublished.blocks[0].html.replace('hands-heart-glass.webp', 'https://new.bereavementcareandsupport.co.uk/assets/img/original-hands-heart.jpg');
const normalizedHome = normalizePublishedPage(homePublished, 'index');
if (!normalizedHome.blocks[1].html.includes('bc-stats-banner') || !normalizedHome.blocks[2].html.includes('bc-trust-line') || normalizedHome.blocks[3].type !== 'languageGrid') { console.error('stats banner/language wheel order wrong after homepage hero'); process.exit(1); }
const homeHtml = renderPage(normalizedHome);
for (const required of ['language-wheel-section','language-globe','Our support is provided in English','hands-heart-glass.webp','href="languages.html#ro"','href="languages.html#ar"']) {
  if (!homeHtml.includes(required)) { console.error(`homepage wheel/hands render missing: ${required}`); process.exit(1); }
}
if (homeHtml.indexOf('language-wheel-section') > homeHtml.indexOf('Get help in 3 taps')) { console.error('language wheel renders after help routes'); process.exit(1); }
if (homeHtml.includes('hands-heart-original.jpg') || homeHtml.includes('original-hands-heart.jpg')) { console.error('wrong solid-heart asset not purged from homepage hero'); process.exit(1); }
console.log('Homepage render test passed: language wheel after hero; accepted glass-heart image used');

const seasonalHome = structuredClone(home);
seasonalHome.blocks.push({ id:'seasonal', type:'richText', html:'<h2>Other support over the Christmas period</h2><p>We will endeavour to return your call the same day.</p>', locked:false, reviewStatus:'approved' });
const seasonalNormalized = normalizePublishedPage(seasonalHome, 'index');
if (JSON.stringify(seasonalNormalized).match(/Other support over the Christmas period|return your call the same day/i)) { console.error('seasonal homepage wording not filtered'); process.exit(1); }
console.log('Seasonal homepage filter test passed');

const dropIn = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/drop-in-support-groups.json'), 'utf8'));
const staleDropIn = structuredClone(dropIn);
staleDropIn.blocks = staleDropIn.blocks.map((block) => ({ ...block, html: block.html
  .replace(/data-map-src="[^"]*"/, 'data-map-src="https://www.google.com/maps?q=Harrow%2C+London&amp;output=embed"')
  .replace(/href="https:\/\/www\.google\.com\/maps\/dir\/[^"]*"/, 'href="https://www.google.com/maps/dir/?api=1&amp;origin=Hartley%20Hall%2C%20Mill%20Hill%20NW7%202JA&amp;destination=Holy%20Trinity%20Church%2C%20Wealdstone%20HA3%205QX"')
  .replace('Open route visiting all 6 venues in Google Maps', 'Open all 6 venues in Google Maps')
  .replace(/<button type="button" data-map-day=[\s\S]*?<\/button>/g, '') }));
const normalizedDropIn = normalizePublishedPage(staleDropIn, 'drop-in-support-groups');
const dropInHtml = renderPage(normalizedDropIn);
if (dropInHtml.includes('maps?q=Harrow')) { console.error('dead generic Harrow map embed not rewritten'); process.exit(1); }
if (!dropInHtml.includes('Open route visiting all 6 venues in Google Maps')) { console.error('honest six-venue route label missing'); process.exit(1); }
if (!dropInHtml.includes('waypoints=')) { console.error('six-venue route waypoints missing'); process.exit(1); }
for (const day of ['all','Mon','Tue','Thu','Fri']) if (!dropInHtml.includes(`data-map-day="${day}"`)) { console.error(`day filter chip ${day} not restored after CMS button stripping`); process.exit(1); }
console.log('Drop-in map test passed: stale embed/link rewritten to route visiting all 6 venues');

const news = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/news.json'), 'utf8'));
const staleBook = structuredClone(news);
staleBook.blocks = staleBook.blocks.map((block) => ({ ...block, html: block.html.replace('Available for £25', 'Available for £20') }));
staleBook.blocks.push({ id:'unrelated-price', type:'richText', html:'<p>Tickets £20</p>', locked:false, reviewStatus:'approved' });
const normalizedBook = normalizePublishedPage(staleBook, 'news');
const bookHtml = renderPage(normalizedBook);
if (!bookHtml.includes('Available for £25') || /Available for £20/.test(bookHtml)) { console.error('stale £20 book price not corrected to £25'); process.exit(1); }
if (!bookHtml.includes('Tickets £20')) { console.error('unrelated £20 amount was wrongly rewritten'); process.exit(1); }
const missingPriceBook = structuredClone(news);
missingPriceBook.blocks = missingPriceBook.blocks.map((block) => ({ ...block, html: block.html.replace('<p class="bc-book-price">Available for £25</p>', '') }));
const restoredBookHtml = renderPage(normalizePublishedPage(missingPriceBook, 'news'));
if (!restoredBookHtml.includes('Available for £25')) { console.error('missing book price not restored'); process.exit(1); }
console.log('Book price test passed: stale £20 corrected, missing £25 restored, unrelated £20 untouched');

const resources = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/resources.json'), 'utf8'));
const staleWinston = structuredClone(resources);
staleWinston.blocks = staleWinston.blocks.map((block) => ({ ...block, html: block.html
  .replace('<strong>Winston’s Wish is now part of Child Bereavement UK</strong>', '<strong>Winston’s Wish</strong>')
  .replace(/(<a href=")https:\/\/www\.childbereavementuk\.org\/("[^>]*><strong>Winston’s Wish<\/strong>)/, '$1https://www.winstonswish.org/$2') }));
const winstonHtml = renderPage(normalizePublishedPage(staleWinston, 'resources'));
if (!winstonHtml.includes('Winston’s Wish is now part of Child Bereavement UK')) { console.error('checked Winston merger wording not restored'); process.exit(1); }
if (winstonHtml.includes('winstonswish.org')) { console.error('stale Winston link not rewritten'); process.exit(1); }
console.log('Winston wording test passed: checked merger wording restored');

// Richard Conradi's Advance Personal Information form stays on his external
// site via his measured bit.ly link (Dave's decision); stale CMS copies with
// the direct Drive link/wording must be rewritten with the advert warning.
const advance = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/advanced-personal-info.json'), 'utf8'));
const staleAdvance = structuredClone(advance);
staleAdvance.blocks = staleAdvance.blocks.map((block) => ({ ...block, html: block.html
  .replaceAll('https://bit.ly/bereavement-care', 'https://drive.google.com/file/d/10ZfTyV1RirKJlCOR_U409MAgE2sFSF3h/view?usp=share_link')
  .replace("Richard Conradi's external Advance Personal Information form allows", "Our 'My Last Wishes' document allows")
  .replace("Get the form from Richard Conradi's external website", 'Get the form')
  .replace('<p><strong>An advert may show first. Please ignore it. Press continue to destination, or just wait 8 seconds and the form will open.</strong></p>',
    '<p class="small-text">This opens a document in Google Drive, where you can read, download and print it. It does not ask you to sign in or fill anything in online.</p>') }));
if (!JSON.stringify(staleAdvance).includes('10ZfTyV1')) { console.error('advance test setup failed: stale Drive link not planted'); process.exit(1); }
const advanceHtml = renderPage(normalizePublishedPage(staleAdvance, 'advanced-personal-info'));
for (const required of ['href="https://bit.ly/bereavement-care"', "Richard Conradi's external", '<strong>An advert may show first. Please ignore it. Press continue to destination, or just wait 8 seconds and the form will open.</strong>']) {
  if (!advanceHtml.includes(required)) { console.error(`advance parity render missing: ${required}`); process.exit(1); }
}
if (advanceHtml.includes('10ZfTyV1') || advanceHtml.includes('read, download and print')) { console.error('stale Drive link/wording rendered for Advance Personal Information'); process.exit(1); }
console.log('Advance Personal Information test passed: Richard external bit.ly link and bold advert warning restored, Drive wording removed');

const staleContact = structuredClone(home); staleContact.slug='contact-us-1';
staleContact.forms = staleContact.forms.map((form) => ({ ...form, mode:'simulated', endpoint:null, googleFormUrl:'https://docs.google.com/forms/d/e/WRONG/viewform', proofPending:false, lockedNotice:'Demonstration version: this form does not send anything yet.', introHtml:'<p class="sim-demo-note">Demonstration version: this form does not send anything yet.</p>' }));
const normalizedContact = normalizePublishedPage(staleContact, 'contact-us-1');
if (normalizedContact.forms[0].mode !== 'native' || normalizedContact.forms[0].googleFormUrl !== 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform' || normalizedContact.forms[0].proofPending !== false) { console.error('stale simulated/wrong-URL contact form not canonicalised'); process.exit(1); }
const contactHtml = renderPage(normalizedContact);
for (const required of ['data-native-form="contact"', 'href="https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform"', 'sent to Bereavement Care only when you press Submit', 'name="Message"']) {
  if (!contactHtml.includes(required)) { console.error(`routed contact render missing: ${required}`); process.exit(1); }
}
if (contactHtml.includes('this form does not send anything yet') || contactHtml.includes('?embedded=true')) { console.error('stale simulated/Google embed contact wording rendered'); process.exit(1); }
const volunteer = normalizeFormConfig({ id:'volunteer', fields:[], submitLabel:'Send', mode:'google-form-embed', endpoint:null, googleFormUrl:'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform', proofPending:true, lockedNotice:'x' });
if (volunteer.mode !== 'simulated' || volunteer.googleFormUrl !== null || volunteer.proofPending !== false) { console.error('unrouted volunteer form must stay simulated'); process.exit(1); }
console.log('Native forms test passed: stale contact canonicalised to native form with Google fallback link and native notice; volunteer stays simulated');

const expectPage = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/page-data/what-to-expect-1.json'), 'utf8'));
const strippedWizard = structuredClone(expectPage);
strippedWizard.blocks = strippedWizard.blocks.map((block) => ({ ...block, html: block.html.replace(/<button\b[^>]*>[\s\S]*?<\/button>/g, '') }));
if (JSON.stringify(strippedWizard).includes('data-wiz-choice')) { console.error('test setup failed: choices not stripped'); process.exit(1); }
const wizardHtml = renderPage(normalizePublishedPage(strippedWizard, 'what-to-expect-1'));
for (const required of ['Step 1 of 3', 'data-wiz-choice="grieving"', 'data-wiz-back', 'data-wiz-again']) {
  if (!wizardHtml.includes(required)) { console.error(`Get help wizard not restored: ${required}`); process.exit(1); }
}
if ((wizardHtml.match(/data-wiz-choice=/g) || []).length !== 6) { console.error('Get help wizard choice count not restored to 6'); process.exit(1); }
console.log('Get help wizard test passed: stripped Step 1 choices restored by normaliser');

// Regression (React hydration #418): form blocks split stored HTML around
// the data-react-form placeholder, leaving unclosed ancestors in the first
// fragment and stray closers in the next. The browser parser rearranged
// those tags in the prerendered page, so hydration failed and the whole
// tree regenerated on every form page. Fragments must be balanced the way
// the parser already treated them, preserving the rendered DOM/visuals.
const balanceCases = [
  ['<section class="psec"><div class="grid"><div class="col">', '<section class="psec"><div class="grid"><div class="col"></div></div></section>'],
  ['</div><div class="side"><p>Hours</p></div></div></section>', '<div class="side"><p>Hours</p></div>'],
  ['<div><p>Text<br>more</p><img src="x.jpg" alt=""></div>', '<div><p>Text<br>more</p><img src="x.jpg" alt=""></div>'],
  ['<div><span>open</div>after', '<div><span>open</span></div>after'],
];
for (const [input, expected] of balanceCases) {
  const actual = balanceHtmlFragment(input);
  if (actual !== expected) { console.error(`balanceHtmlFragment mismatch:\n  in:       ${input}\n  expected: ${expected}\n  actual:   ${actual}`); process.exit(1); }
}
if (!homeHtml.includes('<div class="contact-col"></div></div></section></div><div class="bc-home-contact-button">')) {
  console.error('homepage contact fragment not balanced before the contact button'); process.exit(1);
}
console.log('Hydration fragment test passed: form-block HTML fragments balanced, rendered DOM unchanged');
