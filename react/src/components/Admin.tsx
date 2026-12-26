import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import rawContent from '../content/pages.json';
import type { SiteContent } from '../content/types';
const content = rawContent as SiteContent;
import type { CmsState, FormConfig, LanguageContent, NavItem, PageContent } from '../content/types';
import { audit, loadCmsState, saveCmsState, snapshot } from '../lib/cms-store';
import { GOOGLE_CLIENT_ID, recordCmsEvent, signOut, storedToken, verifyCmsUser } from '../lib/auth';
import { PageView } from './Page';
import { SortableBlock } from './SortableBlock';
import { validatePage } from '../lib/schema';
const RichTextEditor = lazy(() => import('./CmsTools').then((m) => ({ default: m.RichTextEditor })));
const MediaCropper = lazy(() => import('./CmsTools').then((m) => ({ default: m.MediaCropper })));
const PublishDialog = lazy(() => import('./CmsTools').then((m) => ({ default: m.PublishDialog })));
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Eye, FileText, Image, Languages, ListTree, ScrollText, ClipboardList } from 'lucide-react';

type Tab = 'pages' | 'media' | 'navigation' | 'forms' | 'languages' | 'audit';
const clone = <T,>(value: T): T => structuredClone(value);

function Gate({ onUnlock }: { onUnlock: (email: string) => void }) {
  const unlockRef = useRef(onUnlock);
  unlockRef.current = onUnlock;
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    const existing = storedToken();
    if (existing) {
      verifyCmsUser(existing).then((value) => unlockRef.current(value)).catch((e: Error) => { setError(e.message); setChecking(false); });
      return;
    }
    setChecking(false);
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onerror = () => setError('Google sign-in could not load. Check your connection and reload. The CMS remains locked.');
    script.onload = () => {
      window.google?.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        callback: ({ credential }) => verifyCmsUser(credential).then((value) => unlockRef.current(value)).catch((e: Error) => setError(e.message)),
      });
      if (buttonRef.current) window.google?.accounts.id.renderButton(buttonRef.current, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width: '360', locale: 'en-GB' });
    };
    document.head.append(script);
    return () => { script.remove(); };
  }, []);
  return (
    <main id="main" className="admin-gate">
      <section className="gate-card" aria-labelledby="gate-title">
        <img src="./bcs-logo.svg" alt="Bereavement Care and Support" width="360" height="90" />
        <p className="eyebrow">Private editing area</p>
        <h1 id="gate-title">Sign in to edit the prototype</h1>
        <p>Use an approved Google account to continue. If Google shows an account you already use on this device, check it is the right one before continuing.</p>
        <p className="gate-note">Drafts stay in this browser for this prototype. Signing in does not change the live website.</p>
        {checking ? <p role="status">Checking sign-in…</p> : <div ref={buttonRef} className="google-button" />}
        {error && <p className="gate-error" role="alert">{error}</p>}
        <p className="gate-actions"><a href="index.html">Return to prototype</a><a href="tel:+442084275720">Call 020 8427 5720</a></p>
      </section>
    </main>
  );
}

export function Admin() {
  const [email, setEmail] = useState('');
  const [tab, setTab] = useState<Tab>('pages');
  const [state, setState] = useState<CmsState>(() => loadCmsState());
  const [slug, setSlug] = useState(() => typeof window === 'undefined' ? 'index' : new URLSearchParams(window.location.search).get('page') || 'index');
  const [selectedBlock, setSelectedBlock] = useState('');
  const [autosavedAt, setAutosavedAt] = useState('');
  const [publishOpen, setPublishOpen] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const [query, setQuery] = useState('');
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'phone'>('desktop');
  const [notice, setNotice] = useState('');

  const sourcePage = content.pages.find((page) => page.slug === slug) || content.pages[0];
  const page: PageContent = state.draftPages[slug] || state.publishedPages[slug] || sourcePage;
  const nav: NavItem[] = state.navigationDraft || state.navigationPublished || content.navigation;
  const languages: LanguageContent[] = state.languagesDraft || state.languagesPublished || content.languages;
  const uniqueForms = useMemo(() => {
    const map = new Map<string, FormConfig>();
    content.pages.flatMap((p) => p.forms).forEach((form) => { if (!map.has(form.id)) map.set(form.id, form); });
    return [...map.values()];
  }, []);
  const [formId, setFormId] = useState('contact');
  const form = state.formsDraft?.[formId] || state.formsPublished?.[formId] || uniqueForms.find((f) => f.id === formId) || uniqueForms[0];

  if (!email) return <Gate onUnlock={setEmail} />;

  const addMediaFile = (file: File) => {
    if (!file.type.startsWith('image/')) { setNotice('That file is not an image. Choose a photo or picture.'); return; }
    if (file.size > 1500000) { setNotice('That image is over 1.5MB. Choose a smaller copy for this browser prototype.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const next = clone(state);
      next.mediaLibrary = [{ id: crypto.randomUUID(), name: file.name, src: String(reader.result), alt: '', focalX: 50, focalY: 50, crop: '4:3', addedAt: new Date().toISOString() }, ...(next.mediaLibrary || [])];
      audit(next, email, 'draft-saved', 'media-library', `Added local prototype image ${file.name}`);
      commit(next, 'Photo added to the media library. Add alt text, choose crop/focus, then add it to the page.');
    };
    reader.readAsDataURL(file);
  };
  const commit = (next: CmsState, message: string) => { saveCmsState(next); setState(clone(next)); setNotice(message); };
  const updatePage = (updater: (draft: PageContent) => void) => {
    const next = clone(state);
    const draft = clone(page);
    updater(draft);
    next.draftPages[slug] = draft;
    saveCmsState(next); setState(clone(next)); setAutosavedAt(new Date().toLocaleTimeString('en-GB')); setNotice('Autosaved draft in this browser. Preview is current; nothing is published yet.');
  };
  const saveDraft = () => {
    const next = clone(state);
    next.draftPages[slug] = clone(page);
    audit(next, email, 'draft-saved', slug, `Saved draft for ${page.h1}`);
    commit(next, 'Draft saved. It is not visible on the prototype until you publish.');
    void recordCmsEvent('draft', 'pages');
  };
  const publish = () => {
    const problems: string[] = validatePage(page);
    if (page.media.some((media) => !media.alt.trim())) problems.push('Every image needs alt text before publishing.');
    if (page.blocks.some((block) => block.locked && block.reviewStatus !== 'locked')) problems.push('Locked safeguarding/crisis wording cannot be published from this editor.');
    const validFiles = new Set(content.pages.map((item) => item.file));
    if (nav.some((item) => !validFiles.has(item.href) || item.groups?.some((group) => group.links.some(([, href]) => !validFiles.has(href))))) problems.push('Navigation contains a destination that is not a prototype page.');
    if (problems.length) { setNotice(`Not published: ${problems.join(' ')}`); return; }
    const next = clone(state);
    next.history.unshift({ at: new Date().toISOString(), label: `Before publishing ${page.h1}`, state: snapshot(next) });
    next.publishedPages[slug] = clone(page);
    if (next.navigationDraft) next.navigationPublished = clone(next.navigationDraft);
    if (next.languagesDraft) next.languagesPublished = clone(next.languagesDraft);
    if (next.formsDraft) next.formsPublished = clone(next.formsDraft);
    audit(next, email, 'published', slug, `Published prototype snapshot for ${page.h1}; live/twin unchanged`);
    commit(next, 'Published to this browser’s React prototype snapshot. Live site and twin unchanged. Undo is available.');
    void recordCmsEvent('publish', 'pages');
  };
  const undo = () => {
    const [latest, ...rest] = state.history;
    if (!latest) return;
    const next: CmsState = { ...clone(latest.state), history: rest, audit: clone(state.audit) };
    audit(next, email, 'undone', slug, `Undid: ${latest.label}`);
    commit(next, 'Undone. Previous prototype snapshot restored.');
    void recordCmsEvent('undo', 'pages');
  };
  const restore = (index: number) => {
    const item = state.history[index];
    if (!item) return;
    const next: CmsState = { ...clone(item.state), history: clone(state.history), audit: clone(state.audit) };
    audit(next, email, 'restored', slug, `Restored ${item.label}`);
    commit(next, 'History snapshot restored as the current prototype state.');
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'bcs-react-cms-prototype-export.json'; a.click();
    URL.revokeObjectURL(url);
    const next = clone(state); audit(next, email, 'exported', 'cms', 'Exported prototype CMS JSON'); commit(next, 'CMS JSON exported.');
  };
  const reset = () => {
    if (!window.confirm('Reset all local CMS drafts, published snapshots, history and audit in this browser?')) return;
    const next: CmsState = { version: 1, draftPages: {}, publishedPages: {}, history: [], audit: [] };
    audit(next, email, 'reset', 'cms', 'Reset local prototype CMS');
    commit(next, 'Local CMS reset to extracted published content.');
  };

  const published = state.publishedPages[slug] || sourcePage;
  const diff: string[] = [];
  if (page.title !== published.title) diff.push('Page title changed');
  if (page.h1 !== published.h1) diff.push('Main heading changed');
  if (page.description !== published.description) diff.push('Search description changed');
  if (page.blocks.length !== published.blocks.length) diff.push(`Sections: ${published.blocks.length} → ${page.blocks.length}`);
  page.blocks.forEach((block, index) => { if (published.blocks[index] && block.html !== published.blocks[index].html) diff.push(`Section ${index + 1} (${block.type}) changed`); });
  if (state.navigationDraft) diff.push('Navigation draft ready');
  if (state.formsDraft) diff.push('Form wording draft ready');
  if (state.languagesDraft) diff.push('Languages draft ready');

  return (
    <main id="main" className="admin-shell">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Approved editors · Google verified</p>
          <h1>Content studio</h1>
          <p>Edit typed pages and blocks, preview, save drafts, publish to this browser’s prototype snapshot, undo, and audit every action. Safeguarding, crisis, consent and privacy wording is locked.</p>
        </div>
        <div className="admin-actions">
          <span>{email}</span>
          <button type="button" onClick={undo} disabled={!state.history.length}>Undo</button>
          <button type="button" onClick={exportJson}>Export JSON</button>
          <button type="button" onClick={() => { signOut(); setEmail(''); }}>Sign out</button>
        </div>
      </header>
      {notice && <p className="admin-notice" role="status">{notice}{autosavedAt ? ` Autosaved ${autosavedAt}.` : ''}</p>}
      <section className="publish-diff" aria-labelledby="diff-title"><h2 id="diff-title">Ready to publish?</h2>{diff.length ? <ul>{diff.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No unpublished changes on this page.</p>}<p className="fine">Publishing here updates only this browser’s prototype preview. It does not change the live website or preserved twin.</p></section>
      <nav className="admin-tabs" aria-label="CMS sections">
        {(['pages','media','navigation','forms','languages','audit'] as Tab[]).map((item) => (
          <button key={item} type="button" aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item === 'pages' ? <FileText size={18} /> : item === 'media' ? <Image size={18} /> : item === 'navigation' ? <ListTree size={18} /> : item === 'forms' ? <ClipboardList size={18} /> : item === 'languages' ? <Languages size={18} /> : <ScrollText size={18} />} {item[0].toUpperCase() + item.slice(1)}</button>
        ))}
      </nav>

      {tab === 'pages' && (
        <div className="admin-grid">
          <aside className="admin-panel page-list">
            <label>Find a page<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search 48 pages" /></label>
            <div className="page-list-scroll">
              {content.pages.filter((p) => `${p.h1} ${p.slug}`.toLowerCase().includes(query.toLowerCase())).map((p) => (
                <button key={p.slug} type="button" aria-current={slug === p.slug ? 'page' : undefined} onClick={() => setSlug(p.slug)}>
                  <strong>{p.h1}</strong><span>{p.file} · {p.blocks.length} blocks{state.draftPages[p.slug] ? ' · draft' : ''}{state.publishedPages[p.slug] ? ' · local publish' : ''}</span>
                </button>
              ))}
            </div>
          </aside>
          <section className="admin-panel editor-panel" aria-labelledby="editor-title">
            <h2 id="editor-title">Edit page</h2>
            <div className="field-grid">
              <label>Page title<input value={page.title} onChange={(e) => updatePage((draft) => { draft.title = e.target.value; })} /></label>
              <label>Heading<input value={page.h1} onChange={(e) => updatePage((draft) => { draft.h1 = e.target.value; })} /></label>
              <label className="span-2">Search description<textarea rows={3} value={page.description} onChange={(e) => updatePage((draft) => { draft.description = e.target.value; })} /></label>
              <label>Review by<input type="date" value={page.reviewBy} onChange={(e) => updatePage((draft) => { draft.reviewBy = e.target.value; })} /></label>
              <label>Status<select value={page.status} onChange={(e) => updatePage((draft) => { draft.status = e.target.value as PageContent['status']; })}><option value="published">Published</option><option value="draft">Draft</option></select></label>
            </div>
            <h3>Typed blocks</h3>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event: DragEndEvent) => {
                const { active, over } = event;
                if (!over || active.id === over.id) return;
                const from = page.blocks.findIndex((block) => block.id === active.id);
                const to = page.blocks.findIndex((block) => block.id === over.id);
                if (from < 0 || to < 0 || page.blocks[from].locked || page.blocks[to].locked) return;
                updatePage((draft) => { draft.blocks = arrayMove(draft.blocks, from, to); });
              }}>
              <SortableContext items={page.blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
              <div className="block-editor-list">
              {page.blocks.map((block, index) => (
                <SortableBlock key={block.id} id={block.id} disabled={block.locked}>
                <article
                    className={`block-editor ${block.locked ? 'is-locked' : ''} ${selectedBlock === block.id ? 'is-selected' : ''}`}
                    id={`editor-${block.id}`}
                  >
                  <header>
                    <strong>{block.locked ? '🔒' : '⠿'} {index + 1}. {block.type}</strong>
                    <span>{block.locked ? '🔒 Locked — approval required' : block.reviewStatus}</span>
                    <div>
                      <button type="button" disabled={index === 0 || block.locked} onClick={() => updatePage((draft) => { const [item] = draft.blocks.splice(index, 1); draft.blocks.splice(index - 1, 0, item); })}>Move up</button>
                      <button type="button" disabled={index === page.blocks.length - 1 || block.locked} onClick={() => updatePage((draft) => { const [item] = draft.blocks.splice(index, 1); draft.blocks.splice(index + 1, 0, item); })}>Move down</button>
                      <button type="button" disabled={block.locked} onClick={() => updatePage((draft) => { draft.blocks.splice(index, 1); })}>Delete</button>
                    </div>
                  </header>
                  {block.locked ? (
                    <>
                      <p>{block.lockReason}</p>
                      <div className="locked-preview" dangerouslySetInnerHTML={{ __html: block.html }} />
                      <button type="button" onClick={() => { const next = clone(state); audit(next, email, 'approval-requested', block.id, `Approval requested for locked ${block.type} block on ${slug}`); commit(next, 'Approval request recorded in audit. Locked wording was not changed.'); }}>Request approval to change</button>
                    </>
                  ) : (
                    <Suspense fallback={<p>Loading editor…</p>}><RichTextEditor html={block.html} onChange={(html) => updatePage((draft) => { draft.blocks[index].html = html; })} /></Suspense>
                  )}
                </article>
                </SortableBlock>
              ))}
              </div>
              </SortableContext>
              </DndContext>
            <div className="admin-actions">
              <button type="button" onClick={() => updatePage((draft) => { draft.blocks.push({ id: `${slug}-block-${Date.now()}`, type: 'richText', html: '<section class="band"><div class="wrap"><h2>New section</h2><p>Write in plain English.</p></div></section>', locked: false, reviewStatus: 'needs-approval' }); })}>Add text block</button>
              <button type="button" onClick={saveDraft}>Save draft now</button>
              <button className="primary-action" type="button" onClick={() => setPublishOpen(true)}>Publish preview</button>
            </div>
            {state.history.length > 0 && <><h3>History</h3><ul className="history-list">{state.history.map((item, index) => <li key={item.at + index}><span>{new Date(item.at).toLocaleString('en-GB')} — {item.label}</span><button type="button" onClick={() => restore(index)}>Restore</button></li>)}</ul></>}
          </section>
          <section className="admin-panel preview-panel" aria-labelledby="preview-title">
            <div className="preview-head"><h2 id="preview-title"><Eye size={22} /> Preview</h2><div><button type="button" aria-pressed={previewWidth === 'desktop'} onClick={() => setPreviewWidth('desktop')}>Desktop</button><button type="button" aria-pressed={previewWidth === 'phone'} onClick={() => setPreviewWidth('phone')}>Phone</button></div></div>
            <p className="fine">Main-content preview. Select a section in the preview to jump to its editor. Header, footer and cookie notice are shown on the public prototype.</p><div className={`preview-frame preview-${previewWidth}`}><PageView sourcePage={sourcePage} previewPage={page} onSelectBlock={(id) => { setSelectedBlock(id); document.getElementById(`editor-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} /></div>
          </section>
        </div>
      )}

      {tab === 'media' && (
        <section className="admin-panel">
          <h2>Media on {page.h1}</h2>
          <div
            className="media-dropzone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) addMediaFile(file); }}
          >
            <h3>Add a photo</h3>
            <p>Drag and drop an image here, or choose one from this phone or computer. It stays in this browser for the prototype.</p>
            <label className="upload-button">Choose or take a photo<input type="file" accept="image/*" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) addMediaFile(file); }} /></label>
          </div>
          {(state.mediaLibrary || []).length > 0 && <div className="media-editor-grid">{(state.mediaLibrary || []).map((media, index) => (
            <article key={media.id}>
              <Suspense fallback={<p>Loading crop tool…</p>}><MediaCropper src={media.src} crop={media.crop} focalX={media.focalX} focalY={media.focalY} onChange={({ focalX, focalY }) => { const next = clone(state); next.mediaLibrary![index].focalX = focalX; next.mediaLibrary![index].focalY = focalY; commit(next, 'Media focus autosaved.'); }} /></Suspense>
              <strong>{media.name}</strong>
              <label>Alt text (required)<input value={media.alt} onChange={(e) => { const next = clone(state); next.mediaLibrary![index].alt = e.target.value; commit(next, 'Media alt text autosaved.'); }} /></label>
              <label>Crop<select value={media.crop} onChange={(e) => { const next = clone(state); next.mediaLibrary![index].crop = e.target.value; commit(next, 'Media crop autosaved.'); }}><option>16:9</option><option>4:3</option><option>1:1</option><option>3:4</option></select></label>
              <button type="button" disabled={!media.alt.trim()} onClick={() => updatePage((draft) => { draft.blocks.push({ id: `${slug}-media-${Date.now()}`, type: 'media', html: `<section class="band"><div class="wrap"><img src="${media.src}" alt="${media.alt.replaceAll('"', '&quot;')}" style="width:100%;aspect-ratio:${media.crop.replace(':', '/')};object-fit:cover;object-position:${media.focalX}% ${media.focalY}%"></div></section>`, locked: false, reviewStatus: 'needs-approval' }); draft.media.push({ src: media.src, alt: media.alt }); })}>Add to this page</button>
            </article>
          ))}</div>}
          <p>Alt text is required before publishing. Image files remain referenced from the preserved twin in this prototype; replacing a source here changes only the local CMS registry until a charity media library exists.</p>
          <div className="media-editor-grid">
            {page.media.map((media, index) => (
              <article key={media.src + index}>
                <img src={media.src} alt="" loading="lazy" />
                <label>Image URL<input value={media.src} onChange={(e) => updatePage((draft) => { const old = draft.media[index].src; draft.media[index].src = e.target.value; draft.blocks.forEach((block) => { block.html = block.html.split(old).join(e.target.value); }); })} /></label>
                <label>Alt text<input value={media.alt} onChange={(e) => updatePage((draft) => { const old = draft.media[index].alt; draft.media[index].alt = e.target.value; if (old) draft.blocks.forEach((block) => { block.html = block.html.split(`alt="${old}"`).join(`alt="${e.target.value.replaceAll('"', '&quot;')}"`); }); })} /></label>
              </article>
            ))}
          </div>
          <div className="admin-actions"><button type="button" onClick={saveDraft}>Save draft now</button><button className="primary-action" type="button" onClick={() => setPublishOpen(true)}>Publish preview</button></div>
        </section>
      )}

      {tab === 'navigation' && (
        <section className="admin-panel">
          <h2>Navigation</h2><p>Top-level labels and destinations. Mega-menu groups remain structured data; edit group links as “Label | file.html”, one per line.</p>
          {nav.map((item, index) => (
            <article className="nav-editor" key={index}>
              <label>Label<input value={item.label} onChange={(e) => { const next = clone(state); const draft = clone(nav); draft[index].label = e.target.value; next.navigationDraft = draft; commit(next, 'Navigation draft updated.'); }} /></label>
              <label>Destination<input value={item.href} onChange={(e) => { const next = clone(state); const draft = clone(nav); draft[index].href = e.target.value; next.navigationDraft = draft; commit(next, 'Navigation draft updated.'); }} /></label>
              {item.groups?.map((group, groupIndex) => (
                <label key={group.label}>{group.label} links<textarea rows={6} value={group.links.map(([label, href]) => `${label} | ${href}`).join('\n')} onChange={(e) => {
                  const next = clone(state); const draft = clone(nav);
                  draft[index].groups![groupIndex].links = e.target.value.split('\n').filter(Boolean).map((line) => { const [label, href] = line.split('|').map((part) => part.trim()); return [label || '', href || ''] as [string, string]; });
                  next.navigationDraft = draft; commit(next, 'Navigation draft updated.');
                }} /></label>
              ))}
            </article>
          ))}
          <div className="admin-actions"><button className="primary-action" type="button" onClick={() => setPublishOpen(true)}>Publish preview</button></div>
        </section>
      )}

      {tab === 'forms' && (
        <section className="admin-panel">
          <h2>Forms config</h2>
          <p>All forms remain <strong>simulated</strong>. No endpoint can be added here, and no real responses are collected. Consent and safeguarding fields are locked.</p>
          <label>Form<select value={formId} onChange={(e) => setFormId(e.target.value)}>{uniqueForms.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}</select></label>
          <label>Submit button<input value={form.submitLabel} onChange={(e) => { const next = clone(state); const draft = clone(form); draft.submitLabel = e.target.value; next.formsDraft = { ...(next.formsDraft || {}), [formId]: draft }; commit(next, 'Form draft updated.'); }} /></label>
          {form.fields.map((field, index) => (
            <div className="form-field-editor" key={field.name}>
              <strong>{field.name}</strong><span>{field.type}{field.locked ? ' · 🔒 locked' : ''}</span>
              <label>Label<input disabled={field.locked} value={field.label} onChange={(e) => { const next = clone(state); const draft = clone(form); draft.fields[index].label = e.target.value; next.formsDraft = { ...(next.formsDraft || {}), [formId]: draft }; commit(next, 'Form draft updated.'); }} /></label>
              <label className="check-label"><input type="checkbox" disabled={field.locked} checked={field.required} onChange={(e) => { const next = clone(state); const draft = clone(form); draft.fields[index].required = e.target.checked; next.formsDraft = { ...(next.formsDraft || {}), [formId]: draft }; commit(next, 'Form draft updated.'); }} /> Required</label>
            </div>
          ))}
          <div className="admin-actions"><button className="primary-action" type="button" onClick={() => setPublishOpen(true)}>Publish preview</button></div>
        </section>
      )}

      {tab === 'languages' && (
        <section className="admin-panel">
          <h2>Languages</h2><p>Draft, native-speaker-unchecked. The English-service/no-translators notice is locked. No live homepage relink or announcement is made by this CMS.</p>
          {languages.map((language, index) => (
            <article className="language-editor" key={language.code}>
              <strong>{language.englishName} ({language.code})</strong>
              <label>Native name<input value={language.nativeName} onChange={(e) => { const next = clone(state); const draft = clone(languages); draft[index].nativeName = e.target.value; next.languagesDraft = draft; commit(next, 'Language draft updated.'); }} /></label>
              <label>Portal URL<input value={language.portalUrl} onChange={(e) => { const next = clone(state); const draft = clone(languages); draft[index].portalUrl = e.target.value; next.languagesDraft = draft; commit(next, 'Language draft updated.'); }} /></label>
              <label>Locked notice<textarea disabled rows={3} value={language.lockedNotice} /></label>
            </article>
          ))}
          <div className="admin-actions"><button className="primary-action" type="button" onClick={() => setPublishOpen(true)}>Publish preview</button></div>
        </section>
      )}

      {tab === 'audit' && (
        <section className="admin-panel">
          <h2>Audit log</h2>
          {state.audit.length ? <ol className="audit-list">{state.audit.map((event) => <li key={event.id}><strong>{event.action}</strong><span>{new Date(event.at).toLocaleString('en-GB')} · {event.actor} · {event.target}</span><p>{event.detail}</p></li>)}</ol> : <p>No CMS actions yet in this browser.</p>}
          <button type="button" onClick={reset}>Reset local CMS</button>
        </section>
      )}
      <Suspense fallback={null}><PublishDialog open={publishOpen} diff={diff} onOpenChange={setPublishOpen} onConfirm={publish} /></Suspense>
    </main>
  );
}
