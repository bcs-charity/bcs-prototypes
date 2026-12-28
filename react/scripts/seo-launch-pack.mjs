// Dormant SEO launch pack generator (28 Dec 2026).
//
// Builds everything needed for search engines at migration time WITHOUT
// applying any of it: output goes to react/seo-launch-pack/ in the repo,
// never into the served improved-react/ output. The served prototype stays
// noindex,nofollow with prototype titles/bar and no live canonical.
//
// Application happens only in scripts/prerender.mjs when the explicit
// migration flag BCS_MIGRATION_SEO=1 is set for a build. See
// react/docs/seo-launch-pack.md for switch-on and rollback steps.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(fs.readFileSync(path.resolve(root, '../src/content/pages.json'), 'utf8'));
const outDir = path.resolve(root, '../seo-launch-pack');
fs.mkdirSync(outDir, { recursive: true });

export const LIVE_ORIGIN = 'https://bereavementcareandsupport.co.uk';
const FALLBACK_DESCRIPTION = 'Bereavement Care and Support: free, confidential bereavement support in Harrow and Hillingdon. Call 020 8427 5720, Monday, Wednesday and Thursday, 9am to 3pm.';

export function seoForPage(page) {
  const title = page.title.replace(/\s*[—|-]\s*Improved React prototype\s*$/i, '').trim();
  const description = (page.description || '').trim() || FALLBACK_DESCRIPTION;
  const canonical = page.file === 'index.html' ? `${LIVE_ORIGIN}/` : `${LIVE_ORIGIN}/${page.file}`;
  return {
    slug: page.slug,
    file: page.file,
    title,
    description,
    descriptionNeedsReview: !(page.description || '').trim(),
    canonical,
    lang: 'en-GB',
    dir: 'ltr',
    hreflang: page.file === 'languages.html' ? ['en','ro','gu','pa','ta','ur','pl','ar'].map((c) => ({ hreflang: c, href: `${LIVE_ORIGIN}/languages.html?lang=${c}#${c}` })) : [],
    openGraph: {
      'og:type': 'website',
      'og:site_name': 'Bereavement Care and Support',
      'og:title': title,
      'og:description': description,
      'og:url': canonical,
      'og:image': `${LIVE_ORIGIN}/hands-heart-glass.webp`,
      'og:locale': 'en_GB',
    },
    twitter: {
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': `${LIVE_ORIGIN}/hands-heart-glass.webp`,
    },
  };
}

export const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  name: 'Bereavement Care and Support',
  alternateName: 'Bereavement Care',
  url: `${LIVE_ORIGIN}/`,
  logo: `${LIVE_ORIGIN}/bcs-live-logo.png`,
  telephone: '+44 20 8427 5720',
  email: 'admin@bereavementcareandsupport.co.uk',
  foundingDate: '1981',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'The Lodge, 64 Pinner Road',
    addressLocality: 'Harrow',
    postalCode: 'HA1 4HZ',
    addressCountry: 'GB',
  },
  areaServed: ['Harrow', 'Hillingdon'],
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Wednesday', 'Thursday'],
    opens: '09:00',
    closes: '15:00',
  },
  identifier: 'Registered charity number 1157002',
};

// Old live / clean addresses -> improved-twin page. Mirrors the redirect
// stubs prerender.mjs already emits for the prototype; at migration these
// become the live redirect map. Dormant until the flag is set.
export const REDIRECT_MAP = {
  'about-us.html': 'about-us-1.html', 'about.html': 'about-us-1.html',
  'bc-44th-conference.html': 'conference-2020-2024.html',
  'bereavement-feedback.html': 'bereavement-feedback-1.html',
  'bereavement-support.html': 'bereavement-support-1.html',
  'children-&-young-people.html': 'children-and-young-people.html',
  'children-and-young-people-1.html': 'children-and-young-people.html',
  'children.html': 'children-and-young-people.html',
  'childrens-visitors.html': 'childrens-visitors-1.html',
  'conferences.html': 'previous-conferences-1.html',
  'contact-us.html': 'contact-us-1.html', 'contact.html': 'contact-us-1.html',
  'donate.html': 'you-can-donate-here-1.html', 'donors.html': 'our-donors.html',
  'downloads.html': 'downloads-gdpr.html',
  'drop-in-groups.html': 'drop-in-support-groups.html',
  'employees.html': 'our-employees-1.html', 'events.html': 'previous-events-1.html',
  'feedback.html': 'bereavement-feedback-1.html', 'get-help.html': 'what-to-expect-1.html',
  'groups.html': 'drop-in-support-groups.html', 'help.html': 'how-we-can-help-you.html',
  'home.html': 'index.html', 'how-we-can-help-you-1.html': 'how-we-can-help-you.html',
  'how-we-can-help.html': 'how-we-can-help-you.html',
  'membership-form.html': 'membership.html', 'our-donors-1.html': 'our-donors.html',
  'our-employees.html': 'our-employees-1.html',
  'please-support-us.html': 'you-can-donate-here-1.html',
  'podcast.html': 'resources.html', 'podcasts.html': 'resources.html',
  'policies,-gdpr-&-api.html': 'policies-gdpr-and-api.html',
  'policies.html': 'policies-gdpr-and-api.html',
  'previous-conferences.html': 'previous-conferences-1.html',
  'previous-events.html': 'previous-events-1.html',
  'search-results.html': 'search.html', 'stages-of-grief.html': 'the-stages-of-grief-1.html',
  'testimonials.html': 'testimonials-1.html',
  'the-stages-of-grief.html': 'the-stages-of-grief-1.html',
  'training-registration.html': 'training.html',
  'video-library.html': 'video-library-1.html', 'volunteer.html': 'join-our-team.html',
  'what-to-expect.html': 'what-to-expect-1.html',
  'you-can-donate-here.html': 'you-can-donate-here-1.html',
};

export const LANGUAGE_METADATA = [
  { code: 'en', label: 'English', lang: 'en', dir: 'ltr', hash: '#en' },
  { code: 'ro', label: 'Română', lang: 'ro', dir: 'ltr', hash: '#ro' },
  { code: 'gu', label: 'ગુજરાતી', lang: 'gu', dir: 'ltr', hash: '#gu' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', lang: 'pa', dir: 'ltr', hash: '#pa' },
  { code: 'ta', label: 'தமிழ்', lang: 'ta', dir: 'ltr', hash: '#ta' },
  { code: 'ur', label: 'اردو', lang: 'ur', dir: 'rtl', hash: '#ur' },
  { code: 'pl', label: 'Polski', lang: 'pl', dir: 'ltr', hash: '#pl' },
  { code: 'ar', label: 'العربية', lang: 'ar', dir: 'rtl', hash: '#ar' },
];

const pages = content.pages
  .filter((page) => page.slug !== '404' && page.slug !== 'search')
  .map(seoForPage);

fs.writeFileSync(path.join(outDir, 'seo-data.json'), JSON.stringify({
  generatedFrom: 'react/src/content/pages.json',
  applied: false,
  note: 'Dormant. Nothing here is served until a build runs with BCS_MIGRATION_SEO=1 at migration. See react/docs/seo-launch-pack.md.',
  liveOrigin: LIVE_ORIGIN,
  pages,
  languages: LANGUAGE_METADATA,
  structuredData: STRUCTURED_DATA,
  redirects: REDIRECT_MAP,
}, null, 2) + '\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${p.canonical}</loc></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(outDir, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /admin.html\n\nSitemap: ${LIVE_ORIGIN}/sitemap.xml\n`);
fs.writeFileSync(path.join(outDir, 'structured-data.jsonld'), JSON.stringify(STRUCTURED_DATA, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'redirects.json'), JSON.stringify(REDIRECT_MAP, null, 2) + '\n');

console.log(`SEO launch pack (dormant, not applied): ${pages.length} pages, ${pages.filter((p) => p.descriptionNeedsReview).length} fallback descriptions to review, ${Object.keys(REDIRECT_MAP).length} redirects -> react/seo-launch-pack/`);
