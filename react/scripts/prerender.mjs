import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(root, '../../improved-react');
const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
const content = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/pages.json'), 'utf8'));
const { render } = await import(path.resolve(root, '../dist-server/entry-server.js'));

const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
for (const page of content.pages) {
  const html = template
    .replace('<title>Bereavement Care — Improved React prototype</title>', `<title>${escape(page.title)} — Improved React prototype</title>\n    <meta name="description" content="${escape(page.description)}" />`)
    .replace('<div id="root"></div>', `<div id="root">${render(page.slug)}</div>`);
  fs.writeFileSync(path.join(outDir, page.file), html);
}
const admin = template
  .replace('<title>Bereavement Care — Improved React prototype</title>', '<title>Content studio — BCS React CMS prototype</title>\n    <meta name="description" content="Approved-editor gated React CMS prototype for Bereavement Care." />')
  .replace('<div id="root"></div>', `<div id="root">${render('admin')}</div>`);
fs.writeFileSync(path.join(outDir, 'admin.html'), admin);

// Old Google-found / clean addresses: mirror the parity twin's proven
// redirect map so a future switch does not strand search results or old
// bookmarks. Stubs are static (GitHub Pages has no server redirects);
// the 404 page carries the same map for clean paths at a domain root.
const REDIRECTS = {
  'about-us.html':'about-us-1.html','about.html':'about-us-1.html','bc-44th-conference.html':'conference-2020-2024.html',
  'bereavement-feedback.html':'bereavement-feedback-1.html','bereavement-support.html':'bereavement-support-1.html',
  'children-&-young-people.html':'children-and-young-people.html','children-and-young-people-1.html':'children-and-young-people.html',
  'children.html':'children-and-young-people.html','childrens-visitors.html':'childrens-visitors-1.html',
  'conferences.html':'previous-conferences-1.html','contact-us.html':'contact-us-1.html','contact.html':'contact-us-1.html',
  'donate.html':'you-can-donate-here-1.html','donors.html':'our-donors.html','downloads.html':'downloads-gdpr.html',
  'drop-in-groups.html':'drop-in-support-groups.html','employees.html':'our-employees-1.html','events.html':'previous-events-1.html',
  'feedback.html':'bereavement-feedback-1.html','get-help.html':'what-to-expect-1.html','groups.html':'drop-in-support-groups.html',
  'help.html':'how-we-can-help-you.html','home.html':'index.html','how-we-can-help-you-1.html':'how-we-can-help-you.html',
  'how-we-can-help.html':'how-we-can-help-you.html','membership-form.html':'membership.html','our-donors-1.html':'our-donors.html',
  'our-employees.html':'our-employees-1.html','please-support-us.html':'you-can-donate-here-1.html','podcast.html':'resources.html',
  'podcasts.html':'resources.html','policies,-gdpr-&-api.html':'policies-gdpr-and-api.html','policies.html':'policies-gdpr-and-api.html',
  'previous-conferences.html':'previous-conferences-1.html','previous-events.html':'previous-events-1.html',
  'search-results.html':'search.html','stages-of-grief.html':'the-stages-of-grief-1.html','testimonials.html':'testimonials-1.html',
  'the-stages-of-grief.html':'the-stages-of-grief-1.html','training-registration.html':'training.html',
  'video-library.html':'video-library-1.html','volunteer.html':'join-our-team.html','what-to-expect.html':'what-to-expect-1.html',
  'you-can-donate-here.html':'you-can-donate-here-1.html',
};
const pageFiles = new Set(content.pages.map((page) => page.file));
for (const [from, to] of Object.entries(REDIRECTS)) {
  if (pageFiles.has(from) || !pageFiles.has(to)) throw new Error(`Bad redirect ${from} -> ${to}`);
  fs.writeFileSync(path.join(outDir, from), `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Redirecting | Bereavement Care</title><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><p>This page has moved. <a href="${to}">Continue to the current page</a>.</p><script>location.replace(${JSON.stringify(to)} + location.search + location.hash)</script></body></html>\n`);
}
const cleanMap = {};
for (const page of content.pages) cleanMap[page.slug] = page.file;
for (const [from, to] of Object.entries(REDIRECTS)) cleanMap[from.replace(/\.html$/, '')] = to;
const notFoundPath = path.join(outDir, '404.html');
const notFound = fs.readFileSync(notFoundPath, 'utf8');
const redirectScript = `<script>(function(){var MAP=${JSON.stringify(cleanMap)};var parts=location.pathname.split('/').filter(Boolean);var last=decodeURIComponent(parts[parts.length-1]||'').replace(/\\.html$/,'');var target=MAP[last];if(target&&target!=='404.html'){location.replace(target+location.search+location.hash);}})();</script>`;
if (!notFound.includes('var MAP=')) fs.writeFileSync(notFoundPath, notFound.replace('</head>', `${redirectScript}</head>`));
console.log(`Prerendered ${content.pages.length} pages + admin.html + ${Object.keys(REDIRECTS).length} redirect stubs`);

