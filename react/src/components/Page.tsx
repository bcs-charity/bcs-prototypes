import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { ContentBlock, PageContent } from '../content/types';
import { publishedPage } from '../lib/cms-store';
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
  if (parts.length === 1) return (
    <div className={className} aria-current={selected ? 'true' : undefined} data-block-id={block.id}
      onClickCapture={onSelectBlock ? select : undefined} onSubmitCapture={onSelectBlock ? select : undefined}
      title={onSelectBlock ? `Tap to edit: ${name}` : undefined}>
      {affordance}<div dangerouslySetInnerHTML={{ __html: blockHtml(block.html) }} />
    </div>
  );
  const rendered: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) rendered.push(<div key={`html-${i}`} dangerouslySetInnerHTML={{ __html: parts[i] }} />);
    const formIndex = Number(parts[i + 2]);
    if (page.forms[formIndex]) rendered.push(<SimulatedForm key={`form-${i}`} form={page.forms[formIndex]} />);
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
  useContentEnhancements(mainRef);
  const showCrisis = ['how-we-can-help-you','children-and-young-people','contact-us-1','what-to-expect-1'].includes(page.slug)
    && !page.blocks.some((block) => block.type === 'crisis');

  return (
    <main key={previewPage ? `${previewPage.slug}:${previewPage.title}:${previewPage.h1}:${JSON.stringify(previewPage.blocks.map((b) => [b.id,b.html]))}` : page.slug} id="main" ref={mainRef} className={`page page-${page.kind}`}>
      {page.kind === 'languages' && !previewPage ? (
        <Suspense fallback={(
          <section className="band native-languages-fallback">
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
          {page.blocks.map((block, index) => (
            <Fragment key={block.id}>
              <Block block={block} page={page} onSelectBlock={onSelectBlock} selected={selectedBlockId === block.id} />
              {showCrisis && index === 0 && <CrisisStrip />}
            </Fragment>
          ))}
        </>
      )}
      {canInlineEdit && <a className="inline-edit-button" href={`admin.html?page=${page.slug}`}>✎ Edit this page</a>}
      <div className="trust-strip" aria-label="About the charity">
        <span>Registered charity no. 1157002</span><span>Free &amp; confidential</span><span>No time limit</span>
        <span>Harrow &amp; Hillingdon</span><span>Mon, Wed &amp; Thu 9am–3pm</span>
      </div>
    </main>
  );
}
