import type { BlockType, ContentBlock, PageContent } from '../content/types';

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
      html: typeof block?.html === 'string' ? block.html : '',
      locked: Boolean(block?.locked),
      reviewStatus: block?.reviewStatus || 'approved',
    };
  });
  return {
    ...doc,
    blocks,
    forms: Array.isArray(doc.forms) ? doc.forms : [],
    media: Array.isArray(doc.media) ? doc.media : [],
  };
}
