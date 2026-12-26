import type { BlockType, ContentBlock, PageContent } from '../content/types';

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
  const blocks: ContentBlock[] = doc.blocks.map((block, index) => {
    let id = typeof block?.id === 'string' && block.id.trim() ? block.id : `${slug}-block-${index + 1}`;
    if (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    return {
      ...block,
      id,
      type: BLOCK_TYPES.has(block?.type) ? block.type : 'richText',
      html: typeof block?.html === 'string' ? rewriteChristmasAsset(block.html) : '',
      locked: Boolean(block?.locked),
      reviewStatus: block?.reviewStatus || 'approved',
    };
  });
  return {
    ...doc,
    blocks,
    forms: Array.isArray(doc.forms) ? doc.forms : [],
    media: Array.isArray(doc.media) ? doc.media.map((m) => ({ ...m, src: typeof m?.src === 'string' ? rewriteChristmasAsset(m.src) : m?.src })) : [],
  };
}
