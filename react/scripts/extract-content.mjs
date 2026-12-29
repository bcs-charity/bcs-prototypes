import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const root = path.dirname(fileURLToPath(import.meta.url));
const sourceDir = path.resolve(root, '../../improved');
const outFile = path.resolve(root, '../src/content/pages.json');

// The old HTML prototype was deleted on 28 Dec 2026. Committed
// src/content/pages.json and src/content/page-data/*.json are now the
// content source for normal builds, so `npm run build` no longer runs this
// extractor. It remains only as an explicit archive-recovery tool.
if (!fs.existsSync(sourceDir)) {
  console.error('extract-content: ../../improved is absent (deleted prototype). Normal builds use committed src/content JSON; do not re-extract.');
  process.exit(1);
}

const decode = (s = '') => s.replace(/\s+/g, ' ').trim();
const slugOf = (file) => file.replace(/\.html$/, '');
const NATIVE_FORM_NOTICE = 'Your answers are sent to Bereavement Care only when you press Submit and see a confirmation reference. For urgent or time-sensitive messages, call 020 8427 5720 or email admin@bereavementcareandsupport.co.uk.';
const GOOGLE_FORM_ROUTES = {
  contact: { label: 'Contact form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform' },
  referral: { label: 'Child referral form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform' },
  feedback: { label: 'Feedback form', url: 'https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform' },
  training: { label: 'Training enquiry form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform' },
};
const imageManifest = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/image-manifest.json'), 'utf8'));
const lockedPattern = /safeguard|crisis|urgent help|childline|samaritans|consent|confidential|privacy|gdpr|personal information/i;

function formSchema($, form) {
  const fields = [];
  $(form).find('input, textarea, select').each((_, el) => {
    const node = $(el);
    const name = node.attr('name');
    if (!name) return;
    const labelNode = node.closest('label');
    let label = decode(labelNode.clone().children('input,textarea,select').remove().end().text());
    const legend = decode(node.closest('fieldset').children('legend').first().text()).replace(/\*$/, '').trim();
    if (legend && (node.attr('type') === 'radio')) label = legend;
    label = label.replace(/\*$/, '').trim() || name;
    const type = el.tagName === 'textarea' ? 'textarea' : el.tagName === 'select' ? 'select' : (node.attr('type') || 'text');
    const options = type === 'select'
      ? node.find('option').map((__, o) => ({ value: $(o).attr('value') || $(o).text().trim(), label: decode($(o).text()) })).get()
      : type === 'radio' || type === 'checkbox'
        ? [{ value: node.attr('value') || 'yes', label }]
        : undefined;
    const existing = fields.find((f) => f.name === name && (type === 'radio' || type === 'checkbox'));
    if (existing && options) {
      existing.options = [...(existing.options || []), ...options];
      return;
    }
    fields.push({
      name,
      label,
      type,
      required: node.is('[required]'),
      autocomplete: node.attr('autocomplete'),
      placeholder: node.attr('placeholder'),
      rows: node.attr('rows') ? Number(node.attr('rows')) : undefined,
      options,
      locked: lockedPattern.test(`${name} ${label}`),
    });
  });
  const id = $(form).attr('data-sim-form') || 'contact';
  const route = GOOGLE_FORM_ROUTES[id];
  return {
    id,
    fields,
    submitLabel: decode($(form).find('button[type="submit"], button:not([type])').last().text()) || 'Send',
    mode: route ? 'native' : 'simulated',
    endpoint: null,
    googleFormUrl: route?.url || null,
    googleFormLabel: route?.label,
    proofPending: false,
    lockedNotice: route ? NATIVE_FORM_NOTICE : 'Demonstration version: this form does not send anything yet.',
    introHtml: $(form).children('p').filter((_, el) => !$(el).hasClass('sim-status') && !$(el).hasClass('sim-demo-note') && !/Demonstration version:/i.test($(el).text())).map((_, el) => $.html(el)).get().join(''),
    closingHtml: $(form).children('.sim-closing').map((_, el) => $.html(el)).get().join(''),
  };
}

function restructureResources($, main) {
  const box = main.find('.bc-resources').first();
  if (!box.length) return;
  const heading = box.children('h1').first();
  const intro = box.children('p.sub').first();
  const links = box.find('p a').toArray();
  const cards = links.map((el) => {
    const a = $(el).clone();
    const raw = decode(a.clone().children('.sr-only').remove().end().text());
    const [title, ...rest] = raw.split(/\s+[—–-]\s+/);
    a.empty().append(`<strong>${title}</strong>`);
    if (rest.length) a.append(`<span>${rest.join(' — ')}</span>`);
    a.append('<span class="sr-only"> (opens in a new tab)</span>');
    a.addClass('resource-card');
    return `<article>${$.html(a)}</article>`;
  }).join('');
  box.replaceWith(`<div class="resources-intro">${$.html(heading)}${$.html(intro)}</div><div class="resource-link-grid">${cards}</div>`);
  main.find('.bc-seasonal ul, .band ul').addClass('resource-list-grid');
}

function cleanMain($, main, slug) {
  main.find('script, style, .trust, .sim-demo-note').remove();
  main.find('*').each((_, el) => {
    const node = $(el);
    for (const attr of Object.keys(el.attribs || {})) {
      if (attr.startsWith('on') || attr === 'style') node.removeAttr(attr);
    }
    if (el.tagName === 'a') {
      const href = node.attr('href') || '';
      if (href.startsWith('../improved/')) node.attr('href', href.replace('../improved/', ''));
      if (href === 'sms:85258') node.attr('href', 'sms:85258?&body=SHOUT');
      // Richard Conradi's Advance Personal Information form stays on his
      // external site via https://bit.ly/bereavement-care (he measures use
      // there); never expand it to the underlying Drive file. Self-host the leaflet PDF below.
      if (/img1\.wsimg\.com.*leaflet\.pdf/i.test(href)) node.attr('href', 'bereavement-care-leaflet.pdf').removeAttr('data-external');
      node.find('.bc-search-btn').each((_, span) => { const s=$(span); if (!s.text().includes('🔎')) s.text('🔎 ' + s.text().trim()); });
      // Self-hosted short Listen audios: native player via data-audio-local.
      const localAudio = {
        '13sIZmN1S9uGaWvSLZpG4P5NFhqfGHpib': 'assets/audio/introduction.mp3',
        '1nPRh9gEF8RAY1-AK25dQVud2U3eh-ePj': 'assets/audio/what-to-expect.mp3',
        '1JC3j_YnE4Y4K2YNrdjPH6ops9fycAzk3': 'assets/audio/you-dont-have-to-grieve-alone.mp3',
        '1fJXCzw3K9i_wq6ebwvgIyUQT88FaKJj1': 'assets/audio/supporting-children.mp3',
        '1xL6X3Xm0HY2RRYn-UtHpLgikes0yCt9h': 'assets/audio/what-happens-when-you-call.mp3',
        '1H5FB3heENKcagGvCIF4_DmoRJ5iRinbs': 'assets/audio/getting-through-christmas.mp3',
      };
      const driveId = href.match(/drive\.google\.com\/file\/d\/([^/]+)/)?.[1];
      if (driveId && localAudio[driveId]) {
        node.attr('href', localAudio[driveId]).attr('data-audio-local', localAudio[driveId])
          .removeAttr('target').removeAttr('rel').removeAttr('data-external');
        node.find('.sr-only').remove();
      }
      // Audio links: say it is audio, keep the duration.
      if (node.attr('data-player') === 'drive' && /listen|introduction|what to expect/i.test(node.text()) && !/\baudio\b/i.test(node.text())) {
        node.attr('aria-label', `Audio: ${decode(node.clone().children('.sr-only').remove().end().text())} (opens in a new tab)`);
      }
      node.contents().filter((_, n) => n.type === 'text').each((_, n) => { n.data = n.data.replace(/\s*(?:↗|❤|\uFE0F)+\s*/g, ' '); });
      if (/^https?:\/\//.test(href) && !href.includes('new.bereavementcareandsupport.co.uk/assets/')) {
        node.attr('target', '_blank').attr('rel', 'noopener noreferrer');
        if (!/opens in (a )?new tab/i.test(node.text())) {
          node.append('<span class="sr-only"> (opens in a new tab)</span>');
          node.attr('data-external', 'true');
        }
      }
    }
    if (el.tagName === 'img') {
      // Old Christmas card frame is 41% baked-in white on the right;
      // always use the generated full-frame local asset instead.
      if (/live-Christmas-Card-large|christmas-robins\.jpg/i.test(node.attr('src') || '')) {
        node.attr('src', 'christmas-card-robins.jpg');
      }
      if (slug === 'index' && node.hasClass('hero-img') && /(?:original-hands-heart|hands-heart-original)\.jpg/i.test(node.attr('src') || '')) {
        // Accepted non-licensed equivalent: translucent amber glass heart,
        // both hands fully in shot. Never the twin solid-heart stock crop.
        node.attr('src', 'hands-heart-glass.webp').attr('width', '1248').attr('height', '832')
          .attr('alt', 'A hand holding a translucent amber heart up to the sunset over the sea, above an open receiving hand');
      }
      if ((node.attr('src') || '').endsWith('christmas-card-robins.jpg')) {
        node.attr('width', '960').attr('height', '800');
      }
      // Self-host charity images with responsive variants + dimensions.
      const imgName = (node.attr('src') || '').split('/').pop()?.split('?')[0] || '';
      const meta = imageManifest[imgName];
      if (meta && /^https:\/\//.test(node.attr('src') || '')) {
        node.attr('src', meta.src);
        if (meta.variants.length) {
          node.attr('srcset', meta.variants.map(([src, w]) => `${src} ${w}w`).join(', '));
          node.attr('sizes', '(max-width: 700px) 100vw, (max-width: 1200px) 50vw, 800px');
        }
        if (!node.attr('width')) node.attr('width', String(meta.width)).attr('height', String(meta.height));
      }
      node.attr('loading', node.hasClass('hero-img') ? 'eager' : 'lazy');
      node.attr('decoding', 'async');
      if (node.hasClass('hero-img')) node.attr('fetchpriority', 'high');
      if (!node.attr('alt')) node.attr('alt', '');
    }
    if (el.tagName === 'iframe' && /new\.bereavementcareandsupport\.co\.uk\/assets\/docs\//.test(node.attr('src') || '')) {
      node.attr('src', `assets/docs/${node.attr('src').split('/').pop()}`);
    }
    if (el.tagName === 'iframe') {
      node.attr('loading', 'lazy').attr('title', node.attr('title') || 'Embedded content');
    }
  });

  // Language buttons are native to the improved twin: never link out to
  // the preserved twin portal from cards, pills or CMS language records.
  main.find('a[href*="new.bereavementcareandsupport.co.uk/languages.html#"]').each((_, el) => {
    const node = $(el);
    const code = (node.attr('href') || '').split('#')[1] || 'en';
    node.attr('href', `languages.html#${code}`).removeAttr('target').removeAttr('rel').removeAttr('data-external');
    node.find('.sr-only').remove();
  });
  main.find('.language-card .fine').text('Opens here in the improved twin.');
  main.find('.bc-search-btn').each((_, el) => { const n = $(el); n.text(n.text().replace(/\u{1F50E}/gu, '').trim()); });
  if (slug === 'you-can-donate-here-1') {
    // Label must match destination: NowDonate checkout links are labelled
    // NowDonate, never TotalGiving/CAF.
    main.find('a[href*="nowdonate.com"]').each((_, el) => {
      const node = $(el);
      if (/totalgiving|caf/i.test(node.text())) node.text('NowDonate');
    });
    main.find('p').each((_, el) => { const node = $(el); if (node.text().includes('part of') && node.find('a[href*="nowdonate.com"]').length) node.html(node.html().replace(/, part of\s*/, ' through ').replace(/through through/, 'through')); });
  }
  if (slug === 'visits-and-referrals') {
    // Homepage journey card promises professionals/schools a referral route;
    // the landing page must say so up front, not open mid-process.
    main.prepend('<section class="band page-title-band professionals-intro"><div class="wrap"><p class="eyebrow">Professionals, schools and family members</p><h1>Referring someone for bereavement support</h1><p class="sub">If you are a professional, work in a school, or are a family member worried about someone who has been bereaved, you can refer them to Bereavement Care with their agreement. Referrals for children and young people usually come from a parent or guardian, school, CAMHS or the Local Authority. Call us on <a href="tel:02084275720">020 8427 5720</a> or use the referral form below, and we will explain what happens next.</p></div></section>');
  }
  if (slug === 'index') {
    // Dave's switch checklist: seasonal Christmas opening-times wording and
    // the same-day callback promise must not carry into the switched site.
    // Remove both homepage seasonal panels at extraction so rebuilds cannot
    // reintroduce them. Evergreen Christmas articles remain on Blog/Resources.
    main.find('section').filter((_, el) => /Grief at Christmas|Other support over the Christmas period|return your call the same day/i.test($(el).text())).remove();
    // Dave asked for the wheel of languages near the top, not after the
    // long help-route section. Keep hero first, then languages.
    const languages = main.find('.bc-languages').first();
    const hero = main.find('.home-hero').first();
    if (languages.length && hero.length) hero.after(languages);
  }
  if (slug === 'search') {
    main.find('[data-chip="Christmas"]').attr('data-chip', 'Groups').text('Groups');
  }
  if (slug === 'drop-in-support-groups') {
    // External-link pass: generic Harrow embed 404'd and "Open all 6
    // venues" was only a two-venue route. Derive an honest route visiting
    // every listed venue from the venue queries themselves.
    const venues = main.find('[data-map-query]').map((_, el) => $(el).attr('data-map-query')).get().filter(Boolean);
    if (venues.length > 1) {
      const embed = 'https://www.google.com/maps?saddr=' + encodeURIComponent(venues[0]) +
        '&daddr=' + venues.slice(1).map(encodeURIComponent).join('+to:') + '&output=embed';
      const route = 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(venues[0]) +
        '&destination=' + encodeURIComponent(venues[venues.length - 1]) +
        '&waypoints=' + venues.slice(1, -1).map(encodeURIComponent).join('%7C');
      main.find('[data-map-embed]').attr('data-map-src', embed)
        .attr('data-map-title', `Map: route visiting all ${venues.length} drop-in venues`);
      const allLink = main.find('[data-map-all-link]');
      allLink.attr('href', route);
      allLink.contents().filter((_, n) => n.type === 'text').first()
        .replaceWith(`Open route visiting all ${venues.length} venues in Google Maps`);
    }
  }

  // Dave confirmed the book price is £25, not £20. Ensure every IngramSpark
  // book card carries the correct price even if fallback copy regresses.
  main.find('a[href*="shop.ingramspark.com"]').each((_, el) => {
    const link = $(el);
    const card = link.closest('.bc-book-card, .live-content, section');
    card.find('p').each((__, p) => {
      const node = $(p);
      if (/Available for\s*(?:£|&pound;)\s*20(?:\.00)?/i.test(node.text())) node.text('Available for £25');
    });
    if (!/Available for £25/.test(card.text())) {
      const wrap = link.parent('p');
      (wrap.length ? wrap : link).before('<p class="bc-book-price">Available for £25</p>');
    }
  });

  // Checked merger wording where context matters (Resources signposting):
  // Winston’s Wish is now part of Child Bereavement UK.
  main.find('a[href*="winstonswish.org"]').each((_, el) => {
    const link = $(el);
    if (/Winston[’']s Wish/.test(link.text())) {
      link.attr('href', 'https://www.childbereavementuk.org/')
        .text('Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people');
    }
  });
  if (slug === 'resources') restructureResources($, main);
  if (slug === 'video-library-1') {
    const hero = main.find('.video-hero').first();
    const poster = main.find('.video-thumb img').first().attr('src');
    if (hero.length && poster && !hero.find('img').length) {
      hero.append(`<figure class="video-hero-media"><img class="hero-img" src="${poster}" alt="Bereavement Care 25 Years a Charity film still" loading="eager" decoding="async" fetchpriority="high"><figcaption>Films from celebrations, meetings and conferences.</figcaption></figure>`);
      hero.find('.hero-copy').append('<p class="hero-meta">Select a film below to play it. Films open in a new tab.</p>');
    }
    main.find('.video-action').text('Play video');
  }
  // Large visual titles must be real headings; quote copy is a blockquote.
  main.find('p.panel-title').each((_, el) => { el.tagName = 'h2'; });
  main.find('.bc-quote-sec > p').each((_, el) => { el.tagName = 'blockquote'; });
  const firstHeading = main.find('h1,h2,h3,h4,h5,h6').first();
  if (firstHeading.length && firstHeading.get(0).tagName !== 'h1') {
    const originalH1 = main.find('h1').first();
    const headingText = decode(originalH1.text()) || decode($('title').text());
    if (originalH1.length) originalH1.get(0).tagName = 'h2';
    main.prepend(`<section class="band page-title-band"><div class="wrap"><p class="eyebrow">Bereavement Care and Support</p><h1>${headingText}</h1></div></section>`);
  }

  // Correct heading order without changing words or visual hierarchy classes.
  let previous = 1;
  main.find('h1,h2,h3,h4,h5,h6').each((_, el) => {
    const original = Number(el.tagName.slice(1));
    const next = el === main.find('h1').get(0) ? 1 : Math.min(Math.max(original, 2), previous + 1);
    if (next !== original) el.tagName = `h${next}`;
    previous = next;
  });
}

function blockType($, el, html) {
  const cls = $(el).attr('class') || '';
  if (/page-hero|prod-hero/.test(cls)) return 'hero';
  if (/journey/.test(cls)) return 'journeyCards';
  if (/crisis/.test(cls)) return 'crisis';
  if (/language/.test(cls)) return 'languageGrid';
  if (/video/.test(cls)) return 'mediaGrid';
  if (/resource/.test(cls)) return 'resourceGrid';
  if (html.includes('data-react-form')) return 'form';
  if ($(el).find('img').length && decode($(el).text()).length < 80) return 'media';
  return 'richText';
}

const pages = [];
const searchIndex = [];

for (const file of fs.readdirSync(sourceDir).filter((f) => f.endsWith('.html')).sort()) {
  const html = fs.readFileSync(path.join(sourceDir, file), 'utf8');
  const $ = cheerio.load(html);
  const title = decode($('title').text()).replace(/\s*[—|-]\s*Improved prototype$/, '');
  const description = $('meta[name="description"]').attr('content') || '';
  const main = $('main').first().clone();
  const forms = [];
  main.find('form[data-sim-form]').each((index, form) => {
    const schema = formSchema($, form);
    forms.push(schema);
    $(form).replaceWith(`<div data-react-form="${schema.id}" data-form-index="${index}"></div>`);
  });
  cleanMain($, main, slugOf(file));

  let children = main.children().toArray();
  if (children.length === 1 && $(children[0]).children().length > 1 && !$(children[0]).is('section')) {
    children = $(children[0]).children().toArray();
  }
  const blocks = children.map((el, index) => {
    const blockHtml = $.html(el);
    const text = decode($(el).text());
    const type = blockType($, el, blockHtml);
    const locked = type === 'crisis' || lockedPattern.test(text.slice(0, 500)) && /safeguard|crisis|urgent|consent/i.test(text.slice(0, 500));
    return {
      id: `${slugOf(file)}-block-${index + 1}`,
      type,
      html: blockHtml,
      locked,
      lockReason: locked ? 'Safeguarding, crisis, consent or privacy wording — approval required before change.' : undefined,
      reviewStatus: locked ? 'locked' : 'approved',
    };
  }).filter((b) => decode(cheerio.load(b.html).text()) || b.html.includes('<img') || b.html.includes('data-react-form'));

  const h1 = decode(main.find('h1').first().text()) || title;
  const text = decode(main.text());
  pages.push({
    slug: slugOf(file),
    file,
    title,
    description,
    h1,
    kind: file === 'index.html' ? 'home' : file === 'languages.html' ? 'languages' : file === 'search.html' ? 'search' : forms.length ? 'form' : 'standard',
    status: 'published',
    blocks,
    forms,
    media: main.find('img').map((_, img) => ({ src: $(img).attr('src') || '', alt: $(img).attr('alt') || '' })).get(),
    updatedAt: '2026-12-26',
    reviewBy: '2027-03-26',
  });
  searchIndex.push({ slug: slugOf(file), file, title: h1, description, text: text.slice(0, 1600) });
}

// Search data from the HTML prototype is superseded by the full extracted index.
const payload = {
  generatedAt: '2026-12-26',
  source: 'improved HTML prototype, itself preserving twin content',
  pages,
  searchIndex,
  navigation: [
    { label: 'Get help for you', href: 'how-we-can-help-you.html' },
    { label: 'Children and young people', href: 'children-and-young-people.html' },
    { label: 'Drop-in groups', href: 'drop-in-support-groups.html' },
    { label: 'About', href: 'about-us-1.html', groups: [
      { label: 'Who we are', links: [['Background','background.html'],['Trustees','trustees.html'],['Our employees','our-employees-1.html'],['Annual report','annual-report.html']] },
      { label: 'Policies', links: [['Safeguarding','safeguarding-policies.html'],['Privacy','privacy-policy.html'],['Policies & GDPR','policies-gdpr-and-api.html'],['Downloads','downloads-gdpr.html']] },
      { label: 'News & events', links: [['News','news.html'],['Newsletters','newsletters.html'],['Blog','blog.html'],['Previous events','previous-events-1.html'],['Previous conferences','previous-conferences-1.html'],['Conference 2020–2024','conference-2020-2024.html']] },
    ]},
    { label: 'Support us', href: 'you-can-donate-here-1.html', groups: [
      { label: 'Give', links: [['Donate','you-can-donate-here-1.html'],['Our donors','our-donors.html'],['Membership','membership.html']] },
      { label: 'Get involved', links: [['Join our team','join-our-team.html'],['Supporters','bereavement-supporters.html'],['Training','training.html'],['Membership form','membership-1.html']] },
    ]},
    { label: 'More', href: 'resources.html', groups: [
      { label: 'Understanding grief', links: [['What to expect','what-to-expect-1.html'],['FAQs','faqs.html'],['Bereavement support','bereavement-support-1.html'],['About bereavement','about-bereavement.html'],['Stages of grief','the-stages-of-grief-1.html'],['Feeling up and down','feeling-so-up-and-down.html'],['Grief is universal','grief-is-universal.html']] },
      { label: 'Help & resources', links: [['Visits & referrals','visits-and-referrals.html'],['Children’s visitors','childrens-visitors-1.html'],['Resources','resources.html'],['Download our leaflet','bereavement-care-leaflet.pdf'],['Video library','video-library-1.html'],['Advanced personal info','advanced-personal-info.html'],['Languages','languages.html']] },
      { label: 'Stories & feedback', links: [['Testimonials','testimonials-1.html'],['Feedback','bereavement-feedback-1.html'],['Our book','bereavement-care-book-1.html'],['Dangoor award','dangoor-award-ceremony.html']] },
    ]},
    { label: '🔎 Search', href: 'search.html' },
    { label: 'Donate', href: 'you-can-donate-here-1.html', emphasis: true },
  ],
  languages: [
    ['ro','Română','Romanian'],['gu','ગુજરાતી','Gujarati'],['pa','ਪੰਜਾਬੀ','Punjabi'],['ta','தமிழ்','Tamil'],['ur','اردو','Urdu'],['pl','Polski','Polish'],['ar','العربية','Arabic'],
  ].map(([code, nativeName, englishName]) => ({
    code, nativeName, englishName, status: 'draft-native-unchecked',
    portalUrl: `languages.html#${code}`,
    lockedNotice: 'Our support service is in English and we do not currently provide translators. Please bring someone you trust to help translate calls or visits.',
  })),
  site: {
    name: 'Bereavement Care and Support', phoneDisplay: '020 8427 5720', phoneHref: 'tel:+442084275720',
    email: 'admin@bereavementcareandsupport.co.uk', hours: 'Monday, Wednesday and Thursday, 9am–3pm',
    address: 'The Lodge, 64 Pinner Road, Harrow HA1 4HZ', charityNumber: '1157002',
  },
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`);
const meta = { ...payload, pages: pages.map(({ blocks, forms, media, ...rest }) => rest), searchIndex: [] };
fs.writeFileSync(path.resolve(root, '../src/content/meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
fs.writeFileSync(path.resolve(root, '../src/content/search.json'), `${JSON.stringify(payload.searchIndex)}\n`);
const pageDataDir = path.resolve(root, '../src/content/page-data');
fs.mkdirSync(pageDataDir, { recursive: true });
for (const page of pages) fs.writeFileSync(path.join(pageDataDir, `${page.slug}.json`), `${JSON.stringify(page)}\n`);
console.log(`Extracted ${pages.length} pages, ${pages.reduce((n,p)=>n+p.blocks.length,0)} blocks, ${pages.reduce((n,p)=>n+p.forms.length,0)} forms`);
