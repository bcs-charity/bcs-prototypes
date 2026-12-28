import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(root, '../../improved-react');
const issues = [];
for (const file of fs.readdirSync(out).filter((f) => f.endsWith('.html')).sort()) {
  const $ = cheerio.load(fs.readFileSync(path.join(out, file), 'utf8'));
  const isRedirectStub = $('meta[http-equiv="refresh"]').length > 0;
  if (file !== 'admin.html' && !isRedirectStub) {
    const headings = $('main h1,main h2,main h3,main h4,main h5,main h6').map((_, el) => Number(el.tagName.slice(1))).get();
    if (headings.filter((h) => h === 1).length !== 1) issues.push(`${file}: H1 count ${headings.filter((h) => h === 1).length}`);
    let previous = 0;
    for (const heading of headings) {
      if (heading > previous + 1) { issues.push(`${file}: heading skip ${previous}->${heading}`); break; }
      previous = heading;
    }
    if (!$('a.skip-link').length) issues.push(`${file}: missing skip link`);
    if (!$('header.site-header').length || $('footer.site-footer').length !== 1) issues.push(`${file}: missing/duplicate chrome footer=${$('footer.site-footer').length}`);
    if ($('.trust-strip').length) issues.push(`${file}: duplicate footer-like trust strip returned`);
  }
  const ids = $('[id]').map((_, el) => $(el).attr('id')).get();
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicates.length) issues.push(`${file}: duplicate ids ${[...new Set(duplicates)].join(',')}`);
  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').split('#')[0].split('?')[0];
    if (href.endsWith('.html') && !href.startsWith('http') && !fs.existsSync(path.join(out, href))) issues.push(`${file}: broken link ${href}`);
  });
  $('img').each((_, el) => { if ($(el).attr('alt') === undefined) issues.push(`${file}: image missing alt`); });
}
const admin = fs.readFileSync(path.join(out, 'admin.html'), 'utf8');
if (!admin.includes('Sign in to edit the prototype') || !admin.includes('Sign in to edit the prototype')) issues.push('admin.html: gate copy missing');
const home = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
for (const required of ['Compassionate support for grief','020 8427 5720','1157002','Send us a message']) if (!home.includes(required)) issues.push(`index.html: missing ${required}`);
if (issues.length) { console.error(issues.join('\n')); process.exit(1); }
console.log(`Output validation passed: ${fs.readdirSync(out).filter((f)=>f.endsWith('.html')).length} HTML files`);
// Signed-in CMS + desktop retest regressions (appended checks run after main validation)
{
  const cssFile = fs.readdirSync(path.join(out, 'assets')).find((f) => f.endsWith('.css'));
  const css = cssFile ? fs.readFileSync(path.join(out, 'assets', cssFile), 'utf8') : '';
  const regressions = [];
  if (!css.includes('donate-link[aria-current=page]') && !css.includes('donate-link[aria-current="page"]')) regressions.push('donate active CSS missing');
  if (css.includes('.utility-inner{flex-wrap:nowrap;white-space:nowrap;overflow:hidden}')) regressions.push('utility bar still nowrap/overflow hidden');
  const cream = fs.readFileSync(path.join(out, 'bcs-logo-cream.svg'), 'utf8');
  if (cream.includes('<rect')) regressions.push('footer cream logo still has rectangle background');
  if (!cream.includes('translate(18,10)')) regressions.push('footer logo mark not shifted inside viewBox');
  const adminJs = fs.readdirSync(path.join(out, 'assets')).filter((f) => f.startsWith('Admin-')).map((f) => fs.readFileSync(path.join(out, 'assets', f), 'utf8')).join('\n');
  for (const required of ['Undo draft edit', 'Undo new section', 'Undo section edit', 'Undo restore', 'Showing', 'No pages match', 'Editing this section', 'Draft changes', '🔒 Locked', 'photos cannot be chosen or added here', 'No unpublished changes on this page', 'Locked safeguarding page — approval required']) {
    if (!adminJs.includes(required) && !css.includes(required)) regressions.push(`CMS regression copy missing: ${required}`);
  }
  if (!home.includes('mobile-menu-foot') || !home.includes('href="contact-us-1.html">Contact</a>')) regressions.push('phone menu Contact link missing');
  const desktopMega = css.lastIndexOf('grid-template-columns:repeat(3,minmax(240px,1fr))');
  const phoneMega = css.lastIndexOf('grid-template-columns:minmax(0,1fr)');
  if (phoneMega < desktopMega) regressions.push('phone mega-menu single-column rule does not follow desktop override');
  if (!css.includes('.status-box{overflow-wrap:anywhere;padding:1.15rem}')) regressions.push('closed-card email padding/wrap CSS missing');
  if (!css.includes('.mobile-menu-head{z-index:10')) regressions.push('sticky mobile menu head z-index missing');
  if (!css.includes('scroll-padding-top:6rem')) regressions.push('mobile menu scroll padding missing');
  if (!css.includes('.utility-inner a.utility-cms{display:none}')) regressions.push('phone CMS utility clean-hide CSS missing');
  if (!css.includes('text-wrap:balance')) regressions.push('closed-card email balanced wrap CSS missing');
  for (const required of ['Tap a section to edit it', 'Change page', 'Which page do you want to edit?', 'More actions', 'Advanced page code', 'Changes waiting to publish']) {
    if (!adminJs.includes(required)) regressions.push(`CMS UX overhaul copy missing: ${required}`);
  }
  for (const forbidden of ['Typed blocks', 'Add text block', 'Publish preview', 'Forms config']) {
    if (adminJs.includes(forbidden)) regressions.push(`CMS scary-list copy returned: ${forbidden}`);
  }
  if (!css.includes('.cms-drawer{z-index:230')) regressions.push('phone CMS edit sheet CSS missing');
  if (!css.includes('.preview-edit-chip')) regressions.push('preview tap-to-edit chip CSS missing');
  if (!css.includes('.rich-editor-surface .card')) regressions.push('rich editor journey-card overlap reset missing');
  if (!css.includes('.preview-frame .journey-grid{grid-template-columns:repeat(auto-fit')) regressions.push('preview journey-grid responsive rule missing');

  const languagesHtml = fs.readFileSync(path.join(out, 'languages.html'), 'utf8');
  if (languagesHtml.includes('new.bereavementcareandsupport.co.uk/languages.html')) regressions.push('languages page still links out to twin portal');
  for (const code of ['en','ro','gu','pa','ta','ur','pl','ar']) {
    if (!languagesHtml.includes(`languages.html#${code}`) && !home.includes(`languages.html#${code}`)) regressions.push(`native language route missing ${code}`);
    if (!fs.existsSync(path.join(out, 'languages', 'assets', `audio-text-${code}.js`))) regressions.push(`native language audio missing ${code}`);
  }
  if (!fs.existsSync(path.join(out, 'languages', 'assets', 'audio-p2-data.js'))) regressions.push('native welcome audio missing');
  const languageJs = fs.readdirSync(path.join(out, 'assets')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(out, 'assets', f), 'utf8')).join('\n');
  for (const required of ['Draft translation, not yet checked by a native speaker', 'Language you are writing in', 'Will a bilingual adult help you translate?', 'languages/assets/audio-p2-data.js', 'languages/assets/audio-text-']) {
    if (!languageJs.includes(required)) regressions.push(`native languages runtime missing ${required}`);
  }
  if (languageJs.includes('<header><div class="logo"') || languageJs.includes('bcs-logo.svg?v=native-languages-1')) regressions.push('native languages still renders second logo/call header inside content');
  if (languageJs.includes('assets/img/logo.png')) regressions.push('native languages runtime still references missing assets/img/logo.png');
  const textSurfacesSrc = fs.readFileSync(new URL('../src/languages/text-surfaces.js', import.meta.url), 'utf8');
  if (/function listen\(surface\) \{[^}]*shared\.draft/.test(textSurfacesSrc)) regressions.push('languages audio button repeats draft translation notice');
  if (/var keys = \['shared\.english_service'/.test(textSurfacesSrc)) regressions.push('languages shared heading repeated as first body paragraph');
  if (!fs.existsSync(path.join(out, 'bcs-logo.svg'))) regressions.push('native languages hero logo asset missing from output');

  for (const required of ['--page-gutter:max(1.5rem,calc((100% - var(--max))/2))','.content-block>div>section','.site-header{top:-44px}','flex-wrap:nowrap;gap:.15rem .95rem;height:44px','.journey{width:100%','.bc-gap-panel .bc-box-img{aspect-ratio:16/10','.content-block>section.bc-gap-sec,.content-block>div>section.bc-gap-sec,.content-block>section.stats-row,.content-block>div>section.stats-row{padding-inline:1.5rem}']) {
    if (!css.includes(required)) regressions.push(`desktop final CSS missing: ${required}`);
  }
  if ((home.match(/Demonstration\/checking version:/g) || []).length !== 0) regressions.push('homepage demonstration/checking notice is duplicated or missing');
  for (const required of ['.page-hero,.prod-hero{grid-template-columns:minmax(0,1fr)','.language-wheel{width:min(100%,430px)}','body:has(.inline-edit-button) .site-footer{padding-bottom:6.5rem}','.cms-tabs{grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem;display:grid']) {
    if (!css.includes(required)) regressions.push(`phone final CSS missing: ${required}`);
  }
  if (home.includes('<p class="panel-title')) regressions.push('large panel title is not a heading');
  if (!home.includes('<blockquote>When loss touches your life')) regressions.push('homepage quote is not a blockquote');
  if (!home.includes('Improved prototype — not live')) regressions.push('compact utility prototype note missing');
  for (const required of ['Roll back','Published now','Undo publish rolls the server back','Restore as draft','The section editor hit a problem','Drafts on other pages were not touched']) {
    if (!adminJs.includes(required)) regressions.push(`CMS rollback/editor regression copy missing: ${required}`);
  }
  if (adminJs.includes('Loading editor')) regressions.push('CMS editor still has Loading editor lazy fallback');
  const donateHtml = fs.readFileSync(path.join(out, 'you-can-donate-here-1.html'), 'utf8');
  if (!donateHtml.includes('https://www.nowdonate.com/checkout/u12844vs15tb47g9uvxr')) regressions.push('donate NowDonate checkout link missing');
  if (/TotalGiving|CAF Donate|cafonline/i.test(donateHtml)) regressions.push('donate label/href mismatch returned (TotalGiving/CAF label on NowDonate link)');
  const mainJs = fs.readdirSync(path.join(out, 'assets')).filter((f) => f.startsWith('index-') && f.endsWith('.js')).map((f) => fs.readFileSync(path.join(out, 'assets', f), 'utf8')).join('\n');
  // Native forms must never ship without their public charity endpoint.
  // A build that omits VITE_BCS_FORMS_ENDPOINT renders forms that cannot
  // send, so fail output validation instead of silently publishing them.
  const formsEndpoint = 'https://script.google.com/macros/s/AKfycbyVU4YurLYodXVhSRYNK45nYvHcTnsnKS3zYQOo4JdHso3LwSQ2PQg-iamP3MVA33pK/exec';
  if (!mainJs.includes(formsEndpoint)) regressions.push('native forms endpoint missing from main bundle (VITE_BCS_FORMS_ENDPOINT not baked in)');
  // Published CMS content must bypass HTTP cache, or a newly added section
  // publishes on the server but the public page renders the old copy.
  if (!mainJs.includes('no-store')) regressions.push('public CMS fetch does not bypass HTTP cache (no-store missing)');
  if (!mainJs.includes('<section class="band"><div class="wrap">')) regressions.push('bare CMS text section shell wrapping missing');
  if (!home.includes('family=Source+Serif+4') || !css.includes('Source Serif 4')) regressions.push('Source Serif 4 heading font missing');
  if (home.includes('Fraunces') || css.includes('Fraunces') || languageJs.includes('Fraunces')) regressions.push('Fraunces heading font returned');
  if (/Grief at Christmas|Other support over the Christmas period|return your call the same day/i.test(home)) regressions.push('homepage seasonal Christmas/same-day wording returned');
  if (home.includes('live-Christmas-Card-large')) regressions.push('homepage still references white-slab Christmas source');
  // Purge regression: no served HTML/JSON may reference the legacy
  // white-slab Christmas asset in any form (JS purge code excluded).
  for (const f of fs.readdirSync(out).filter((x) => /\.(html|json)$/.test(x))) {
    const body = fs.readFileSync(path.join(out, f), 'utf8');
    if (/assets\/(img\/)?christmas-robins\.jpg|live-Christmas-Card-large/i.test(body)) regressions.push(`${f} still references legacy Christmas asset`);
  }
  for (const stub of ['donate.html','contact.html','get-help.html','children.html','home.html']) { const body=fs.readFileSync(path.join(out,stub),'utf8'); if(!body.includes('http-equiv="refresh"')) regressions.push(`redirect stub missing ${stub}`); }
  const notFound=fs.readFileSync(path.join(out,'404.html'),'utf8'); if(!notFound.includes('var MAP=')) regressions.push('404 clean-path redirect map missing');
  if (!css.includes('.form-intro:empty,.form-closing:empty{display:none}')) regressions.push('empty form intro pill guard missing');
  if (!/\.bcs-wiz-choice>strong\{[^}]*display:block/.test(css) || !/\.bcs-wiz-choice>span\{[^}]*display:block/.test(css)) regressions.push('wizard choice title/description block layout missing');
  const referralsHtml = fs.readFileSync(path.join(out, 'visits-and-referrals.html'), 'utf8');
  if (!referralsHtml.includes('Referring someone for bereavement support') || !referralsHtml.includes('Professionals, schools and family members')) regressions.push('professionals referral landing heading/intro missing');
  for (const required of ['language-wheel-section','language-globe','Our support is provided in English','src="hands-heart-glass.webp"']) {
    if (!home.includes(required)) regressions.push(`homepage Dave feedback missing: ${required}`);
  }
  if (home.indexOf('language-wheel-section') > home.indexOf('Get help in 3 taps')) regressions.push('language wheel is not near top of homepage');
  if (!fs.existsSync(path.join(out, 'hands-heart-glass.webp'))) regressions.push('accepted glass-heart image missing from output');
  if (home.includes('Forms do not send')) regressions.push('homepage still says forms do not send');
  if (fs.existsSync(path.join(out, 'hands-heart-original.jpg'))) regressions.push('wrong solid-heart image still in output');
  if (home.includes('hands-heart-original.jpg')) regressions.push('homepage still references wrong solid-heart image');
  const dropInHtml = fs.readFileSync(path.join(out, 'drop-in-support-groups.html'), 'utf8');
  if (dropInHtml.includes('maps?q=Harrow')) regressions.push('dead generic Harrow map embed returned');
  if (!dropInHtml.includes('Open route visiting all 6 venues in Google Maps')) regressions.push('honest six-venue route label missing');
  if (!dropInHtml.includes('waypoints=')) regressions.push('six-venue route waypoints missing from drop-in page');
  if (!dropInHtml.includes('saddr=Hartley%20Hall')) regressions.push('six-venue route embed missing from drop-in page');
  for (const bookFile of ['news.html','bereavement-care-book-1.html']) {
    const bookHtml = fs.readFileSync(path.join(out, bookFile), 'utf8');
    if (!bookHtml.includes('Available for £25')) regressions.push(`${bookFile} book price £25 missing`);
    if (/Available for (?:£|&pound;)\s*20(?:\.00)?\b/i.test(bookHtml)) regressions.push(`${bookFile} stale book price £20 returned`);
  }
  const resourcesHtml = fs.readFileSync(path.join(out, 'resources.html'), 'utf8');
  if (!resourcesHtml.includes('Winston’s Wish is now part of Child Bereavement UK')) regressions.push('checked Winston merger wording missing from Resources');
  if (resourcesHtml.includes('winstonswish.org')) regressions.push('stale Winston separate-charity link returned');

  const googleForms = {
    contact: 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform',
    referral: 'https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform',
    feedback: 'https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform',
    training: 'https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform',
  };
  const formPages = {
    'contact-us-1.html':'contact', 'how-we-can-help-you.html':'contact',
    'children-and-young-people.html':'referral', 'visits-and-referrals.html':'referral',
    'bereavement-feedback-1.html':'feedback', 'training.html':'training',
  };
  for (const [file, formId] of Object.entries(formPages)) {
    const body = fs.readFileSync(path.join(out, file), 'utf8');
    if (!body.includes(`data-native-form="${formId}"`)) regressions.push(`${file}: ${formId} native form missing`);
    if (body.includes(`${googleForms[formId]}?embedded=true`) || body.includes('docs.google.com/forms') && body.includes('<iframe')) regressions.push(`${file}: ${formId} Google Form embed returned`);
    if (!body.includes(`href="${googleForms[formId]}"`)) regressions.push(`${file}: ${formId} Google Form fallback link missing`);
    if (!body.includes('sent to Bereavement Care only when you press Submit')) regressions.push(`${file}: ${formId} native notice missing`);
    if (body.includes('Checking version') || body.includes('not yet proved end to end')) regressions.push(`${file}: ${formId} stale checking wording returned`);
    if (body.includes('this form does not send anything yet')) regressions.push(`${file}: ${formId} stale simulated wording returned`);
  }
  if (!adminJs.includes('Delivery to the charity admin inbox has been proved')) regressions.push('CMS native forms proof note missing');
  if (regressions.length) { console.error(regressions.join('\n')); process.exit(1); }
  console.log('CMS/desktop regression checks passed');
}
