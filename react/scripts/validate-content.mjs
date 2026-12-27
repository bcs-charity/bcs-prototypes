import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/pages.json'), 'utf8'));
const failures = [];
const GOOGLE_FORM_ROUTES = {
  contact: 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform',
  referral: 'https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform',
  feedback: 'https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform',
  training: 'https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform',
};
const check = (condition, message) => { if (!condition) failures.push(message); };
check(content.pages.length === 48, `expected 48 pages, got ${content.pages.length}`);
check(new Set(content.pages.map((p) => p.slug)).size === 48, 'duplicate page slug');
for (const page of content.pages) {
  check(page.blocks.length > 0, `${page.slug}: no blocks`);
  check(!page.blocks.some((b) => /<script|on\w+=/i.test(b.html)), `${page.slug}: unsafe script/handler in content`);
  for (const form of page.forms) {
    const route = GOOGLE_FORM_ROUTES[form.id];
    if (route) {
      check(form.mode === 'google-form-embed' && form.endpoint === null && form.googleFormUrl === route && form.proofPending === true, `${page.slug}: ${form.id} charity Google Form route/checking state is wrong`);
      check(/signed-out access and notification arrival have not yet been confirmed/.test(form.lockedNotice), `${page.slug}: ${form.id} checking notice missing`);
    } else {
      check(form.mode === 'simulated' && form.endpoint === null && !form.googleFormUrl, `${page.slug}: unrouted form is not simulated`);
    }
    check(form.fields.length > 0, `${page.slug}: empty form`);
  }
}
check(content.pages.flatMap((p) => p.blocks).some((b) => b.locked), 'no locked safeguarding/crisis blocks');
check(content.languages.length === 7, 'expected seven languages');
check(content.navigation.length === 8, 'expected eight top-level nav items');
const allText = content.pages.map((p) => p.blocks.map((b) => b.html).join(' ')).join(' ');
for (const required of ['116 123', '85258', '0800 1111', '020 8427 5720', '1157002']) {
  check(allText.includes(required) || JSON.stringify(content.site).includes(required), `missing ${required}`);
}
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log(`Content validation passed: ${content.pages.length} pages, ${content.pages.reduce((n,p)=>n+p.blocks.length,0)} blocks, ${content.pages.reduce((n,p)=>n+p.forms.length,0)} forms (4 charity Google Forms checking, rest simulated)`);
