import type { BlockType, ContentBlock, FormConfig, PageContent } from '../content/types';

export const GOOGLE_FORM_CHECKING_NOTICE = 'Demonstration/checking version: this charity Google Form is connected for checking, but signed-out access and notification arrival have not yet been confirmed. Please do not rely on it for urgent or time-sensitive messages; call 020 8427 5720 or email admin@bereavementcareandsupport.co.uk. Your answers are sent only when you press Submit in the Google Form and see its confirmation.';
export const GOOGLE_FORM_ROUTES: Record<string, { label: string; url: string }> = {
  contact: { label: 'Contact form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform' },
  referral: { label: 'Child referral form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform' },
  feedback: { label: 'Feedback form', url: 'https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform' },
  training: { label: 'Training enquiry form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform' },
};

/**
 * Four charity Workspace Google Forms are routed form-by-form. Signed-out
 * access and notification inbox arrival are not yet proved, so the
 * demonstration/checking wording stays and no form is claimed fully proved.
 * Canonicalise every stale CMS/local copy: an old simulated config, a wrong
 * URL, or a removed checking notice cannot override the charity route.
 * Volunteer/membership have no charity form yet and stay simulated.
 */
export function normalizeFormConfig<T extends FormConfig>(form: T): T {
  const route = GOOGLE_FORM_ROUTES[form?.id];
  if (!route) return { ...form, mode: 'simulated', endpoint: null, googleFormUrl: null, proofPending: false };
  const stripStaleDemoNote = (html?: string) => html?.replace(/<p[^>]*class="[^"]*sim-demo-note[^"]*"[^>]*>[\s\S]*?<\/p>/gi, '').trim();
  return {
    ...form,
    introHtml: stripStaleDemoNote(form.introHtml),
    closingHtml: stripStaleDemoNote(form.closingHtml),
    mode: 'google-form-embed',
    endpoint: null,
    googleFormUrl: route.url,
    googleFormLabel: route.label,
    proofPending: true,
    lockedNotice: GOOGLE_FORM_CHECKING_NOTICE,
  };
}


/**
 * The old Christmas card asset is 41% baked-in white on the right. It kept
 * resurfacing on desktop from stale localStorage CMS snapshots / cached
 * bundles even after D1 and the prerender were updated, because hydration
 * swaps the bundled page for the CMS/local copy. Rewrite every legacy
 * Christmas URL to the generated full-frame asset at every entry point so
 * no stale copy can reintroduce the white slab.
 */
export function rewriteChristmasAsset(value: string): string {
  return value
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/(?:img\/)?christmas-robins\.jpg/gi, 'christmas-card-robins.jpg')
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?christmas-robins\.jpg/gi, 'christmas-card-robins.jpg')
    .replace(/https?:\/\/[^"'\s]*live-Christmas-Card-large[^"'\s]*/gi, 'christmas-card-robins.jpg');
}

const DROP_IN_VENUES = [
  'Hartley Hall, Flower Lane, Mill Hill, London NW7 2JA',
  'Holy Trinity Church, Gateway Close, Northwood HA6 2RP',
  'Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon UB10 9LS',
  'St Giles Church Hall, 1 High Road, Ickenham UB10 8LE',
  "St Margaret's Church, Windsor Street, Uxbridge UB8 1AB",
  'Holy Trinity Church, High Street, Wealdstone HA3 5QX',
];
const dropInEmbed = 'https://www.google.com/maps?saddr=' + encodeURIComponent(DROP_IN_VENUES[0]) +
  '&amp;daddr=' + DROP_IN_VENUES.slice(1).map(encodeURIComponent).join('+to:') + '&amp;output=embed';
const dropInRoute = 'https://www.google.com/maps/dir/?api=1&amp;origin=' + encodeURIComponent(DROP_IN_VENUES[0]) +
  '&amp;destination=' + encodeURIComponent(DROP_IN_VENUES[DROP_IN_VENUES.length - 1]) +
  '&amp;waypoints=' + DROP_IN_VENUES.slice(1, -1).map(encodeURIComponent).join('%7C');

/**
 * External-link pass fault: the drop-in map embed pointed at a generic
 * Harrow query (404 to the checker) and the "Open all 6 venues" link was
 * only a two-venue route. Google Maps cannot show six arbitrary pins from
 * one search URL, so both now honestly describe/open a route visiting all
 * six venues. Rewrite stale CMS/local copies at every entry point.
 */
const DROP_IN_DAY_CHIPS = '<button type="button" data-map-day="all" aria-pressed="true">All days</button>' +
  '<button type="button" data-map-day="Mon" aria-pressed="false">Monday</button>' +
  '<button type="button" data-map-day="Tue" aria-pressed="false">Tuesday</button>' +
  '<button type="button" data-map-day="Thu" aria-pressed="false">Thursday</button>' +
  '<button type="button" data-map-day="Fri" aria-pressed="false">Friday</button>';

export function rewriteDropInMap(value: string): string {
  return value
    // CMS sanitiser strips stored <button> elements; restore trusted chips.
    .replace(/(<div class="bc-map-chips"[^>]*>)\s*(<\/div>)/gi, `$1${DROP_IN_DAY_CHIPS}$2`)
    .replace(/https:\/\/www\.google\.com\/maps\?q=Harrow%2C\+London(?:&amp;|&)output=embed/gi, dropInEmbed)
    .replace(/https:\/\/www\.google\.com\/maps\/dir\/\?api=1(?:&amp;|&)origin=Hartley%20Hall%2C%20Mill%20Hill%20NW7%202JA(?:&amp;|&)destination=Holy%20Trinity%20Church%2C%20Wealdstone%20HA3%205QX/gi, dropInRoute)
    .replace(/Map: all 6 drop-in venues/g, 'Map: route visiting all 6 drop-in venues')
    .replace(/Open all 6 venues in Google Maps/g, 'Open route visiting all 6 venues in Google Maps');
}


/**
 * Dave confirmed the book price is £25 (IngramSpark), not the £20 on the
 * referring copy. Correct stale £20 book prices and restore the price line
 * if a stale CMS/local copy has no price at all. Targeted at the IngramSpark
 * book card only, so unrelated £20 amounts elsewhere are untouched.
 */
export function rewriteBookPrice(value: string): string {
  if (!/shop\.ingramspark\.com|BEREAVEMENT CARE Story of the Harrow Charity/i.test(value)) return value;
  let out = value
    .replace(/(Available for\s*)(?:£|&pound;|&#0*163;|&#x0*a3;)\s*20(?:\.00)?\b/gi, '$1£25')
    .replace(/(Available for\s*)20\s+pounds\b/gi, '$1£25')
    .replace(/<p([^>]*)>\s*(?:£|&pound;|&#0*163;)\s*20(?:\.00)?\s*<\/p>(?=[\s\S]{0,600}?shop\.ingramspark\.com)/gi,
      '<p$1>Available for £25</p>');
  out = out.replace(/(<p[^>]*>\s*)?(<a\b[^>]*href=(["'])[^"']*shop\.ingramspark\.com[^"']*\3[^>]*>)/gi,
    (match, wrap: string | undefined, anchor: string, _q: string, offset: number, whole: string) =>
      /Available for £25/.test(whole.slice(Math.max(0, offset - 350), offset))
        ? match
        : `<p class="bc-book-price">Available for £25</p>${wrap || ''}${anchor}`);
  return out;
}


/**
 * Checked merger wording: Winston’s Wish is now part of Child Bereavement
 * UK. Rewrite the stale separate-charity Resources link in stale CMS/local
 * copies and point it at the merged charity.
 */
export function rewriteWinstonWording(value: string): string {
  return value
    .replace(/<a([^>]*?)href=(["'])https?:\/\/(?:www\.)?winstonswish\.org\/?\2([^>]*)>Winston[’']s Wish — support for bereaved children and young people<\/a>/gi,
      '<a$1href="https://www.childbereavementuk.org/"$3>Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people</a>')
    .replace(/<a([^>]*?)href=(["'])https?:\/\/(?:www\.)?winstonswish\.org\/?\2([^>]*)><strong>Winston[’']s Wish<\/strong>/gi,
      '<a$1href="https://www.childbereavementuk.org/"$3><strong>Winston’s Wish is now part of Child Bereavement UK</strong>')
    .replace(/<strong>Winston[’']s Wish<\/strong>(<span>support for bereaved children and young people<\/span>)/g,
      '<strong>Winston’s Wish is now part of Child Bereavement UK</strong>$1')
    .replace(/Winston[’']s Wish — support for bereaved children and young people/g,
      'Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people');
}


/** Dave asked for the homepage search button below the search picture. */
export function rewriteSearchButtonOrder(value: string): string {
  return value.replace(
    /(<p>\s*<a[^>]*class="[^"]*bc-search-btn[^"]*"[^>]*>[\s\S]*?<\/a>\s*<\/p>)\s*(<img[^>]*class="[^"]*bc-search-img[^"]*"[^>]*>)/gi,
    '$2$1',
  );
}

export function rewriteMistakenHandsAsset(value: string): string {
  // hands-heart-original.jpg only ever named the mistaken homepage copy,
  // so it is safe to purge from a whole stale localStorage snapshot.
  return value.replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?hands-heart-original\.jpg/gi, 'hands-heart-glass.webp');
}
export function rewriteHomepageHands(value: string): string {
  // Accepted non-licensed hero: translucent amber glass heart, whole
  // composition. Homepage-hero scoped: purge the twin stock-style
  // solid-heart URL too (other pages legitimately use that filename).
  return rewriteMistakenHandsAsset(value)
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/img\/original-hands-heart\.jpg/gi, 'hands-heart-glass.webp')
    .replace(/alt="Hands holding a small heart up to the sunset over the sea"/gi,
      'alt="A hand holding a translucent amber heart up to the sunset over the sea, above an open receiving hand"');
}

export function isExpiredHomepageSeasonalBlock(block: ContentBlock): boolean {
  return /Grief at Christmas|Other support over the Christmas period|return your call the same day/i.test(block.html);
}

export function orderHomepageBlocks(page: PageContent): ContentBlock[] {
  if (page.slug !== 'index') return page.blocks;
  const languageIndex = page.blocks.findIndex((block) => block.type === 'languageGrid');
  if (languageIndex <= 1) return page.blocks;
  const blocks = [...page.blocks];
  const [language] = blocks.splice(languageIndex, 1);
  blocks.splice(1, 0, language);
  return blocks;
}

const BLOCK_TYPES = new Set<BlockType>([
  'hero', 'richText', 'journeyCards', 'crisis', 'form', 'media', 'mediaGrid', 'resourceGrid', 'languageGrid',
]);

/**
 * Normalise a published page coming from the CMS server before it replaces
 * the prerendered bundled page during hydration.
 *
 * A section added in the CMS has an id/type that the bundled page has never
 * seen (for example `faqs-block-1735…` / `richText`). It must render exactly
 * like a bundled section: unknown or missing types fall back to a text
 * section instead of being dropped, and missing/duplicate ids are made
 * unique so React keys cannot collide with an existing section and swallow
 * the new one. Drafts are untouched — this only shapes the public copy.
 */
export function normalizePublishedPage(doc: PageContent, slug: string): PageContent | null {
  if (!doc || doc.slug !== slug || !Array.isArray(doc.blocks)) return null;
  const seen = new Set<string>();
  const blocks: ContentBlock[] = doc.blocks.filter((block) => slug !== 'index' || !isExpiredHomepageSeasonalBlock(block as ContentBlock)).map((block, index) => {
    let id = typeof block?.id === 'string' && block.id.trim() ? block.id : `${slug}-block-${index + 1}`;
    if (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    return {
      ...block,
      id,
      type: BLOCK_TYPES.has(block?.type) ? block.type : 'richText',
      html: typeof block?.html === 'string' ? rewriteSearchButtonOrder(rewriteWinstonWording(rewriteBookPrice(rewriteDropInMap(slug === 'index' && block?.type === 'hero' ? rewriteHomepageHands(rewriteChristmasAsset(block.html)) : rewriteChristmasAsset(block.html))))) : '',
      locked: Boolean(block?.locked),
      reviewStatus: block?.reviewStatus || 'approved',
    };
  });
  return {
    ...doc,
    blocks: orderHomepageBlocks({ ...doc, blocks }),
    forms: Array.isArray(doc.forms) ? doc.forms.map((form) => normalizeFormConfig(form)) : [],
    media: Array.isArray(doc.media) ? doc.media.map((m, index) => ({ ...m, src: typeof m?.src === 'string' ? (slug === 'index' && index === 0 ? rewriteHomepageHands(rewriteChristmasAsset(m.src)) : rewriteChristmasAsset(m.src)) : m?.src })) : [],
  };
}
