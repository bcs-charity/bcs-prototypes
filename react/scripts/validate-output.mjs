import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(root, '../../improved-react');
const issues = [];
for (const file of fs.readdirSync(out).filter((f) => f.endsWith('.html')).sort()) {
  const $ = cheerio.load(fs.readFileSync(path.join(out, file), 'utf8'));
  if (file !== 'admin.html') {
    const headings = $('main h1,main h2,main h3,main h4,main h5,main h6').map((_, el) => Number(el.tagName.slice(1))).get();
    if (headings.filter((h) => h === 1).length !== 1) issues.push(`${file}: H1 count ${headings.filter((h) => h === 1).length}`);
    let previous = 0;
    for (const heading of headings) {
      if (heading > previous + 1) { issues.push(`${file}: heading skip ${previous}->${heading}`); break; }
      previous = heading;
    }
    if (!$('a.skip-link').length) issues.push(`${file}: missing skip link`);
    if (!$('header.site-header').length || !$('footer.site-footer').length) issues.push(`${file}: missing chrome`);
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
for (const required of ['Compassionate support for grief','020 8427 5720','1157002','Demonstration version']) if (!home.includes(required)) issues.push(`index.html: missing ${required}`);
if (issues.length) { console.error(issues.join('\n')); process.exit(1); }
console.log(`Output validation passed: ${fs.readdirSync(out).filter((f)=>f.endsWith('.html')).length} HTML files`);
