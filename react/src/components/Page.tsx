import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { ContentBlock, PageContent } from '../content/types';
import { publishedPage } from '../lib/cms-store';
import { orderHomepageBlocks } from '../lib/public-page';
import { fetchPublishedPage } from '../lib/cms-api';
import { CMS_ALLOWED_EMAILS } from '../lib/auth';
import { CrisisStrip } from './Chrome';
import { SearchExperience, SimulatedForm, useContentEnhancements } from './Interactive';

const LanguagesExperience = lazy(() => import('./LanguagesExperience').then((m) => ({ default: m.LanguagesExperience })));

export function isSimpleRichHtml(html: string) {
  return !/<(section|div|img|svg|table|form|iframe|video|audio|figure|input|button|select|textarea)\b/i.test(html);
}

export function plainBlockName(block: ContentBlock) {
  const heading = block.html.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i)?.[1]
    .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (heading) return heading;
  return {
    hero: 'Opening section', richText: 'Text section', journeyCards: 'Help route cards', crisis: 'Urgent help',
    form: 'Form section', media: 'Photo section', mediaGrid: 'Photo gallery', resourceGrid: 'Resource links', languageGrid: 'Language links',
  }[block.type] || 'Text section';
}

/**
 * Bundled sections carry their own <section class="band"><div class="wrap">
 * shell, which is where the page gutter/padding comes from. A text section
 * added in the CMS is bare heading/paragraph HTML, so without a shell it
 * renders flush and unpadded against the previous section. Wrap bare HTML
 * at render time (public page and CMS preview alike); the stored draft
 * HTML is unchanged, so the rich-text editor still sees simple markup.
 */
export function blockHtml(html: string) {
  return /^\s*<(section|div)\b/i.test(html) ? html : `<section class="band"><div class="wrap">${html}</div></section>`;
}


/** Hide decorative emoji from screen readers; visible text is unchanged.
 * Only text outside tags is touched, so attributes (alt/aria-label) stay intact,
 * and emoji already wrapped in aria-hidden spans are not double-wrapped. */
export function hideDecorativeEmoji(html: string): string {
  return html.split(/(<[^>]+>)/g).map((part, i, parts) => {
    if (part.startsWith('<')) return part;
    if (/aria-hidden="true"/.test(parts[i - 1] || '')) return part;
    return part.replace(/(🔊|📞|🏠|❤️|☎)/g, '<span aria-hidden="true">$1</span>');
  }).join('');
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/**
 * A form block's stored HTML is split around its data-react-form
 * placeholder, so each fragment is unbalanced: the first leaves ancestor
 * tags (section/div) unclosed and the next starts with their stray
 * closing tags. Rendered as-is, the browser's HTML parser rearranges
 * those tags when it parses the prerendered page, so the parsed DOM no
 * longer matches React's tree and hydration fails (React error #418,
 * whole tree regenerated on the client).
 *
 * Balance each fragment the same way the parser already treats it inside
 * its wrapper div: drop closing tags with no matching open tag in the
 * fragment, and append closing tags for anything left open. The DOM —
 * and therefore Dave's visual layout — is exactly what the client
 * already renders today; only the emitted HTML becomes valid.
 */
export function balanceHtmlFragment(html: string): string {
  const stack: string[] = [];
  let out = '';
  let last = 0;
  const tagPattern = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+(?:"[^"]*"|'[^']*'|[^<>"'])*)?)(\/?)>/g;
  for (let match = tagPattern.exec(html); match; match = tagPattern.exec(html)) {
    out += html.slice(last, match.index);
    last = match.index + match[0].length;
    const [, closing, rawTag, , selfClosing] = match;
    if (!rawTag) { out += match[0]; continue; } // comment
    const tag = rawTag.toLowerCase();
    if (VOID_TAGS.has(tag) || selfClosing) { out += match[0]; continue; }
    if (!closing) { stack.push(tag); out += match[0]; continue; }
    const openIndex = stack.lastIndexOf(tag);
    if (openIndex === -1) continue; // stray closer: parser drops it too
    // Close anything opened inside this tag first, as the parser does.
    for (let i = stack.length - 1; i > openIndex; i--) out += `</${stack[i]}>`;
    stack.length = openIndex;
    out += match[0];
  }
  out += html.slice(last);
  for (let i = stack.length - 1; i >= 0; i--) out += `</${stack[i]}>`;
  return out;
}

const LANGUAGE_WHEEL = [
  { code: 'ro', label: 'Română', x: 50, y: 8 },
  { code: 'gu', label: 'ગુજરાતી', x: 82.7, y: 23.8 },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', x: 90.9, y: 59.3 },
  { code: 'ta', label: 'தமிழ்', x: 68.2, y: 87.8 },
  { code: 'ur', label: 'اردو', x: 31.8, y: 87.8 },
  { code: 'pl', label: 'Polski', x: 9.1, y: 59.3 },
  { code: 'ar', label: 'العربية', x: 17.3, y: 23.8 },
] as const;

function LanguageWheel({ block }: { block: ContentBlock }) {
  const found = new Map<string, { href: string; label: string }>();
  for (const match of block.html.matchAll(/<a\b[^>]*href="([^"]*languages\.html#([a-z]{2}))"[^>]*>([\s\S]*?)<\/a>/gi)) {
    found.set(match[2].toLowerCase(), {
      href: `languages.html#${match[2].toLowerCase()}`,
      label: match[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    });
  }
  return (
    <section className="language-wheel-section" aria-labelledby="language-wheel-heading">
      <div className="language-wheel-copy">
        <p className="eyebrow">Languages</p>
        <h2 id="language-wheel-heading">Information in other languages</h2>
        <p className="language-wheel-english"><strong>Our support is provided in English.</strong> Information is available in the following languages.</p>
        <p>Choose a language to read information here in the improved twin. If you need help translating a call or visit, please bring a bilingual adult you trust.</p>
      </div>
      <nav className="language-wheel" aria-label="Information in other languages">
        <div className="language-wheel-orbit" aria-hidden="true" />
        <svg className="language-globe" viewBox="0 0 320 320" role="img" aria-label="Globe surrounded by seven languages">
          <defs>
            <radialGradient id="language-globe-fill" cx="34%" cy="28%" r="78%">
              <stop offset="0%" stopColor="#eef3df" />
              <stop offset="42%" stopColor="#b9cdb4" />
              <stop offset="78%" stopColor="#7fa58b" />
              <stop offset="100%" stopColor="#527d68" />
            </radialGradient>
            <linearGradient id="language-globe-line" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f4d58a" />
              <stop offset="55%" stopColor="#d9ad55" />
              <stop offset="100%" stopColor="#a9782d" />
            </linearGradient>
            <clipPath id="language-globe-clip"><circle cx="160" cy="160" r="132" /></clipPath>
          </defs>
          <circle cx="160" cy="160" r="140" fill="none" stroke="rgba(201,151,63,.34)" strokeWidth="2" strokeDasharray="3 9" />
          <circle cx="160" cy="160" r="132" fill="url(#language-globe-fill)" />
          <g clipPath="url(#language-globe-clip)" fill="none" stroke="url(#language-globe-line)" strokeWidth="4" strokeLinecap="round" opacity=".92">
            <ellipse cx="160" cy="160" rx="132" ry="48" />
            <ellipse cx="160" cy="160" rx="132" ry="94" />
            <ellipse cx="160" cy="160" rx="48" ry="132" />
            <ellipse cx="160" cy="160" rx="94" ry="132" />
            <path d="M28 160h264M160 28v264" />
            <path d="M58 86c48 28 156 28 204 0M58 234c48-28 156-28 204 0" opacity=".62" />
          </g>
          <ellipse cx="112" cy="88" rx="66" ry="34" fill="rgba(255,255,255,.28)" transform="rotate(-24 112 88)" />
          <circle cx="160" cy="160" r="132" fill="none" stroke="#b98a3e" strokeWidth="5" />
          <circle cx="160" cy="160" r="121" fill="none" stroke="rgba(255,255,255,.42)" strokeWidth="2" />
        </svg>
        {LANGUAGE_WHEEL.map((language) => {
          const link = found.get(language.code);
          return (
            <a
              key={language.code}
              className={`language-wheel-pill language-wheel-pill-${language.code}`}
              href={link?.href || `languages.html#${language.code}`}
              hrefLang={language.code}
              lang={language.code}
              style={{ '--wheel-x': `${language.x}%`, '--wheel-y': `${language.y}%` } as React.CSSProperties}
            >
              {link?.label || language.label}
            </a>
          );
        })}
      </nav>
    </section>
  );
}

function Block({ block, page, onSelectBlock, selected }: { block: ContentBlock; page: PageContent; onSelectBlock?: (id: string) => void; selected?: boolean }) {
  const parts = block.html.split(/<div data-react-form="([^"]+)" data-form-index="(\d+)"><\/div>/g);
  const name = plainBlockName(block);
  const select = (event: React.SyntheticEvent) => {
    if (!onSelectBlock) return;
    event.preventDefault();
    event.stopPropagation();
    onSelectBlock(block.id);
  };
  const affordance = onSelectBlock ? (
    <button type="button" className="preview-edit-chip" onClick={select} aria-label={`${block.locked ? 'View locked section' : 'Edit section'}: ${name}`}>
      {block.locked ? '🔒 Locked' : selected ? 'Editing' : '✎ Edit'}
    </button>
  ) : null;
  const className = `content-block block-${block.type} ${onSelectBlock ? 'preview-editable' : ''} ${selected ? 'preview-selected' : ''} ${block.locked ? 'preview-locked' : ''}`;
  if (block.type === 'languageGrid') return (
    <div className={className} aria-current={selected ? 'true' : undefined} data-block-id={block.id}
      onClickCapture={onSelectBlock ? select : undefined} onSubmitCapture={onSelectBlock ? select : undefined}
      title={onSelectBlock ? `Tap to edit: ${name}` : undefined}>
      {affordance}<LanguageWheel block={block} />
    </div>
  );
  if (parts.length === 1) return (
    <div className={className} aria-current={selected ? 'true' : undefined} data-block-id={block.id}
      onClickCapture={onSelectBlock ? select : undefined} onSubmitCapture={onSelectBlock ? select : undefined}
      title={onSelectBlock ? `Tap to edit: ${name}` : undefined}>
      {affordance}<div dangerouslySetInnerHTML={{ __html: hideDecorativeEmoji(blockHtml(block.html)) }} />
    </div>
  );
  const rendered: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) rendered.push(<div key={`html-${i}`} dangerouslySetInnerHTML={{ __html: hideDecorativeEmoji(balanceHtmlFragment(parts[i])) }} />);
    const formIndex = Number(parts[i + 2]);
    if (page.forms[formIndex]) rendered.push(<SimulatedForm key={`form-${i}`} form={page.forms[formIndex]} homepage={page.slug==='index'} />);
  }
  return (
    <div className={className} aria-current={selected ? 'true' : undefined} data-block-id={block.id}
      onClickCapture={onSelectBlock ? select : undefined} onSubmitCapture={onSelectBlock ? select : undefined}
      title={onSelectBlock ? `Tap to edit: ${name}` : undefined}>{affordance}{rendered}</div>
  );
}

export function PageView({ sourcePage, previewPage, onSelectBlock, selectedBlockId }: { sourcePage: PageContent; previewPage?: PageContent; onSelectBlock?: (id: string) => void; selectedBlockId?: string }) {
  const [published, setPublished] = useState(sourcePage);
  const page = previewPage || published;
  const [canInlineEdit, setCanInlineEdit] = useState(false);
  useEffect(() => {
    if (previewPage) return;
    try {
      const token = localStorage.getItem('bcs_react_cms_google_id') || '';
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      setCanInlineEdit(CMS_ALLOWED_EMAILS.has(String(payload.email || '').toLowerCase()) && payload.exp * 1000 > Date.now());
    } catch { setCanInlineEdit(false); }
  }, [previewPage]);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { if (!previewPage) { setPublished(publishedPage(sourcePage));
    let live = true;
    void fetchPublishedPage(sourcePage.slug).then((doc) => { if (live && doc) setPublished(doc); });
    return () => { live = false; }; } }, [sourcePage, previewPage]);
  useEffect(() => {
    if (!selectedBlockId) return;
    document.querySelector(`[data-block-id="${CSS.escape(selectedBlockId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selectedBlockId, page.slug]);
  useContentEnhancements(mainRef, `${page.slug}:${page.blocks.map((block) => `${block.id}:${block.html.length}`).join('|')}`);
  const showCrisis = ['how-we-can-help-you','children-and-young-people','contact-us-1','what-to-expect-1'].includes(page.slug)
    && !page.blocks.some((block) => block.type === 'crisis');

  return (
    <main key={previewPage ? `${previewPage.slug}:${previewPage.title}:${previewPage.h1}:${JSON.stringify(previewPage.blocks.map((b) => [b.id,b.html]))}` : page.slug} id="main" ref={mainRef} className={`page page-${page.kind}`}>
      {page.kind === 'languages' && !previewPage ? (
        <Suspense fallback={(
          <section className="band native-languages-fallback"><span id="en" lang="en" hidden></span><span id="ro" lang="ro" hidden></span><span id="gu" lang="gu" hidden></span><span id="pa" lang="pa" hidden></span><span id="ta" lang="ta" hidden></span><span id="ur" lang="ur" hidden></span><span id="pl" lang="pl" hidden></span><span id="ar" lang="ar" hidden></span>
            <p className="eyebrow">Information in other languages</p>
            <h1>Languages</h1>
            <p>Our support is in English only and we do not provide translators.</p>
            <p className="footer-languages">
              <a href="languages.html#en" lang="en">English</a>
              <a href="languages.html#ro" lang="ro">Română</a>
              <a href="languages.html#gu" lang="gu">ગુજરાતી</a>
              <a href="languages.html#pa" lang="pa">ਪੰਜਾਬੀ</a>
              <a href="languages.html#ta" lang="ta">தமிழ்</a>
              <a href="languages.html#ur" lang="ur">اردو</a>
              <a href="languages.html#pl" lang="pl">Polski</a>
              <a href="languages.html#ar" lang="ar">العربية</a>
            </p>
          </section>
        )}>
          <LanguagesExperience />
        </Suspense>
      ) : page.kind === 'search' && !previewPage ? <SearchExperience /> : (
        <>
          {orderHomepageBlocks(page).map((block, index) => (
            <Fragment key={block.id}>
              <Block block={block} page={page} onSelectBlock={onSelectBlock} selected={selectedBlockId === block.id} />
              {showCrisis && index === 0 && <CrisisStrip />}
            </Fragment>
          ))}
        </>
      )}
      {canInlineEdit && <a className="inline-edit-button" href={`admin.html?page=${page.slug}`}>✎ Edit this page</a>}
    </main>
  );
}
