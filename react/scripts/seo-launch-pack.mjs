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

// Proposed page-specific replacements for the 19 pages that had no
// description of their own and fell back to the one generic text above
// (reviewed against page content 28 Dec 2026). These are proposals only:
// descriptionNeedsReview stays true until Dave approves or rewrites them,
// and nothing is served unless a migration build sets BCS_MIGRATION_SEO=1.
// Deliberately no prices, staff/trustee names or founding-year claims, so
// the text does not go stale or pre-empt Dave's accuracy checks.
export const PROPOSED_DESCRIPTIONS = {
  'about-bereavement': 'Reactions to bereavement explained: shock, numbness, anger, guilt and low mood are common, and there is no right or wrong way to grieve.',
  'about-us-1': 'About Bereavement Care: a local charity offering free, confidential support to bereaved adults and children in Harrow, Hillingdon and nearby areas.',
  'bereavement-care-book-1': 'Bereavement Care: Story of the Harrow Charity, 1980 to 2023, by John A Spencer. Buy the book, with all proceeds going to Bereavement Care.',
  'bereavement-feedback-1': 'Share feedback on Bereavement Care support. Tell us what helped and what we could do better, so we can improve our service for bereaved people.',
  'blog': 'The Bereavement Care blog: reflections and guidance on grief, Grief Awareness Week, Christmas and coping after someone you love has died.',
  'dangoor-award-ceremony': 'Bereavement Care won the Dangoor Award in November 2024 from the Faith and Belief Forum during Inter Faith Week. See the award and video.',
  'feeling-so-up-and-down': 'Feeling up and down after a bereavement is a normal part of grief. Read why steadier days and sudden sadness can sit side by side.',
  'gdpr': 'Download Bereavement Care GDPR documents, including our consent form and general privacy notices for clients, members and volunteers.',
  'membership': 'Individual and corporate membership of Bereavement Care: support the charity, with newsletters, event details, discounts and individual AGM voting.',
  'our-donors': 'Thank you to the trusts, organisations and supporters whose generosity helps Bereavement Care be there for bereaved people. See our donors.',
  'our-employees-1': 'Meet the Bereavement Care employees: our Executive Officer, who runs the charity day to day, and our Bereavement Support Coordinator.',
  'previous-conferences-1': 'Look back at previous Bereavement Care annual conferences, including their themes, pictures and the ideas and conversations they shared.',
  'previous-events-1': 'Previous Bereavement Care events, from garden parties and afternoon teas to carol singing, raising funds and bringing supporters together.',
  'privacy-policy': 'The Bereavement Care privacy policy: how we collect, use and safeguard your personal information when you contact us or use our services.',
  'resources': 'Bereavement resources and helpful links: guides from other organisations, books and reading, seasonal support and planning-ahead guidance.',
  'testimonials-1': 'Testimonials from people supported by Bereavement Care, in their own words, about bereavement visitors, support groups and being listened to.',
  'the-stages-of-grief-1': 'The stages of grief explained gently: grief does not follow a straight line, a timetable or a map, and there is no wrong way to feel.',
  'trustees': 'Meet the Bereavement Care trustees, elected at the Annual General Meeting and responsible for the strategic management of the charity.',
  'video-library-1': 'Watch Bereavement Care films from celebrations, meetings, conferences and AGMs, including our 25 Years a Charity commemorative videos.',
};

// Proposed titles for fallback-description pages whose title had no
// charity name (and, for stages of grief, inconsistent capitalisation).
// Same status as above: proposal for Dave, dormant until migration.
export const PROPOSED_TITLES = {
  'bereavement-care-book-1': 'Bereavement Care Book | Bereavement Care',
  'bereavement-feedback-1': 'Bereavement Feedback | Bereavement Care',
  'feeling-so-up-and-down': 'Feeling So Up and Down | Bereavement Care',
  'our-employees-1': 'Our Employees | Bereavement Care',
  'previous-conferences-1': 'Previous Conferences | Bereavement Care',
  'previous-events-1': 'Previous Events | Bereavement Care',
  'the-stages-of-grief-1': 'The Stages of Grief | Bereavement Care',
  'trustees': 'Our Trustees | Bereavement Care',
  'video-library-1': 'Video Library | Bereavement Care',
};

export function seoForPage(page) {
  const title = PROPOSED_TITLES[page.slug]
    || page.title.replace(/\s*[—|-]\s*Improved React prototype\s*$/i, '').trim();
  const ownDescription = (page.description || '').trim();
  const description = ownDescription || PROPOSED_DESCRIPTIONS[page.slug] || FALLBACK_DESCRIPTION;
  const descriptionSource = ownDescription ? 'page'
    : PROPOSED_DESCRIPTIONS[page.slug] ? 'proposed-dave-review' : 'fallback';
  const canonical = page.file === 'index.html' ? `${LIVE_ORIGIN}/` : `${LIVE_ORIGIN}/${page.file}`;
  return {
    slug: page.slug,
    file: page.file,
    title,
    description,
    descriptionNeedsReview: !ownDescription,
    descriptionSource,
    titleNeedsReview: Boolean(PROPOSED_TITLES[page.slug]),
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
  note: 'Dormant. Nothing here is served until a build runs with BCS_MIGRATION_SEO=1 at migration. Proposed descriptions/titles (descriptionSource proposed-dave-review) still need Dave approval. See react/docs/seo-launch-pack.md.',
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

console.log(`SEO launch pack (dormant, not applied): ${pages.length} pages, ${pages.filter((p) => p.descriptionNeedsReview).length} proposed descriptions for Dave to review, ${Object.keys(REDIRECT_MAP).length} redirects -> react/seo-launch-pack/`);
