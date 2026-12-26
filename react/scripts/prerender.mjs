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
console.log(`Prerendered ${content.pages.length} pages + admin.html`);
