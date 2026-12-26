import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(root, '../../improved-react');
const files = fs.readdirSync(out).filter((f) => f.endsWith('.html')).sort();
const idsByFile = new Map();
const issues = [];
let internal = 0;
let external = 0;
let anchors = 0;
const externalUrls = new Set();

for (const file of files) {
  const $ = cheerio.load(fs.readFileSync(path.join(out, file), 'utf8'));
  idsByFile.set(file, new Set($('[id]').map((_, el) => $(el).attr('id')).get()));
}

for (const file of files) {
  const $ = cheerio.load(fs.readFileSync(path.join(out, file), 'utf8'));
  $('a[href], link[href], img[src], script[src], iframe[src], source[src], video[src], audio[src]').each((_, el) => {
    const raw = $(el).attr('href') || $(el).attr('src') || '';
    if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return;
    if (/^(mailto:|tel:|sms:)/i.test(raw)) {
      if (/\s/.test(raw)) issues.push(`${file}: whitespace in ${raw}`);
      return;
    }
    if (/^https?:\/\//i.test(raw)) {
      external += 1;
      externalUrls.add(raw.replaceAll('&amp;', '&'));
      try { new URL(raw.replaceAll('&amp;', '&')); } catch { issues.push(`${file}: malformed external URL ${raw}`); }
      if (/^http:\/\/(?!www\.bereavementcareandsupport\.co\.uk\/?$)/i.test(raw)) issues.push(`${file}: insecure external URL ${raw}`);
      return;
    }
    const [beforeHash, hash = ''] = raw.split('#');
    const targetPath = decodeURIComponent(beforeHash.split('?')[0].replace(/^\.\//, ''));
    const targetFile = targetPath || file;
    internal += 1;
    if (!fs.existsSync(path.join(out, targetFile))) {
      issues.push(`${file}: missing internal target ${raw}`);
      return;
    }
    if (hash && targetFile.endsWith('.html')) {
      anchors += 1;
      // Language hashes are application routes handled by the native
      // languages experience, not DOM ids in the prerender.
      if (!(targetFile === 'languages.html' && /^(en|ro|gu|pa|ta|ur|pl|ar)$/.test(hash)) && !idsByFile.get(targetFile)?.has(decodeURIComponent(hash))) {
        issues.push(`${file}: missing anchor ${raw}`);
      }
    }
  });
}

if (issues.length) {
  console.error([...new Set(issues)].join('\n'));
  process.exit(1);
}
console.log(`Link validation passed: ${files.length} HTML files, ${internal} internal references, ${anchors} anchors, ${external} external references (${externalUrls.size} unique external URLs syntax-checked)`);
