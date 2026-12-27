import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { LIVE_LOGO_SRC } from '../lib/live-logo';
import rawContent from '../content/pages.json';
import type { SiteContent } from '../content/types';
const content = rawContent as SiteContent;
import type { CmsState, FormConfig, LanguageContent, NavItem, PageContent } from '../content/types';
import { audit, loadCmsState, saveCmsState, snapshot } from '../lib/cms-store';
import { GOOGLE_CLIENT_ID, recordCmsEvent, signOut, storedToken, verifyCmsUser } from '../lib/auth';
import { fetchServerHistory, fetchServerState, publishServerDoc, rollbackServerDoc, saveServerDraft, uploadServerMedia, type ServerRevision, type SiteDoc } from '../lib/cms-api';
import { PageView, isSimpleRichHtml, plainBlockName } from './Page';
import { validatePage } from '../lib/schema';
// Static import on purpose: Admin itself is already a lazy chunk, and a
// second lazy hop for the editor meant a stale/failed chunk after a deploy
// left the phone sheet on "Loading editor…" forever or crashed it blank.
import { MediaCropper, PublishDialog, RichTextEditor, StructuredSectionEditor } from './CmsTools';
import { Eye, FileText, Image, Languages, ListTree, ScrollText, ClipboardList, X, History, Search } from 'lucide-react';

type Tab = 'pages' | 'media' | 'navigation' | 'forms' | 'languages' | 'audit';
type UndoEntry =
  | { kind: 'draft'; state: CmsState; label: string; slug: string }
  | { kind: 'publish'; label: string; slug: string; previousRev: number };

class EditorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
const clone = <T,>(value: T): T => structuredClone(value);
const textOf = (html: string) => html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const snippet = (value: string, max = 180) => { const text = textOf(value); return text.length > max ? `${text.slice(0, max - 1)}…` : text || '(empty)'; };
const normaliseSearch = (value: string) => value.toLowerCase().replace(/[-_.]+/g, ' ').replace(/\s+/g, ' ').trim();
const plural = (count: number, singular: string, pluralForm = `${singular}s`) => `${count} ${count === 1 ? singular : pluralForm}`;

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
        <img src={LIVE_LOGO_SRC} alt="Bereavement Care and Support" width="343" height="150" />
        <p className="eyebrow">Private editing area</p>
        <h1 id="gate-title">Sign in to edit the prototype</h1>
        <p>Use an approved Google account to continue. If Google shows an account you already use on this device, check it is the right one before continuing.</p>
        <p className="gate-note">Drafts save to the CMS server when it is reachable (this browser keeps an offline copy). Publishing updates the improved twin, not the live 123 Reg website.</p>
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
  const [query, setQuery] = useState('');
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'phone'>(() => typeof window !== 'undefined' && window.innerWidth < 760 ? 'phone' : 'desktop');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pageSettingsOpen, setPageSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const lastUndoTransaction = useRef<{ key: string; at: number } | null>(null);
  const serverRevs = useRef<Record<string, number>>({});
  const publishedRevs = useRef<Record<string, number>>({});
  const [serverHistory, setServerHistory] = useState<ServerRevision[] | null>(null);
  const [historyBusy, setHistoryBusy] = useState(false);
  const syncTimer = useRef<number | undefined>(undefined);
  const syncDrafts = (next: CmsState, pageSlug: string) => {
    window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      const draft = next.draftPages[pageSlug];
      if (draft) void saveServerDraft('page', pageSlug, draft, serverRevs.current[`page:${pageSlug}`]).then((r) => {
        if (r.draftRev) serverRevs.current[`page:${pageSlug}`] = r.draftRev;
        if (r.conflict) setNotice('Someone else saved a newer draft on the server. Reload the CMS before editing further; your browser copy is kept.');
      });
      if (next.navigationDraft || next.languagesDraft || next.formsDraft) {
        const siteDoc: SiteDoc = { navigation: next.navigationDraft || next.navigationPublished || content.navigation,
          languages: next.languagesDraft || next.languagesPublished || content.languages,
          forms: next.formsDraft || next.formsPublished || {}, site: content.site };
        void saveServerDraft('site', 'site', siteDoc, serverRevs.current['site:site']).then((r) => { if (r.draftRev) serverRevs.current['site:site'] = r.draftRev; });
      }
    }, 800);
  };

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
  const hasGlobalChanges = (!!state.navigationDraft && JSON.stringify(state.navigationDraft) !== JSON.stringify(state.navigationPublished || content.navigation))
    || (!!state.languagesDraft && JSON.stringify(state.languagesDraft) !== JSON.stringify(state.languagesPublished || content.languages))
    || (!!state.formsDraft && Object.values(state.formsDraft).some((item) => JSON.stringify(item) !== JSON.stringify(state.formsPublished?.[item.id] || uniqueForms.find((candidate) => candidate.id === item.id))));

  const hasPageChanges = JSON.stringify(page) !== JSON.stringify(state.publishedPages[slug] || sourcePage);
  const lockedBlocks = sourcePage.blocks.filter((block) => block.locked);
  const hasLockedContent = lockedBlocks.length > 0;
  const isFullyLockedPage = sourcePage.blocks.length > 0 && lockedBlocks.length === sourcePage.blocks.length;
  const filteredPages = content.pages.filter((item) => {
    const needle = normaliseSearch(query);
    if (!needle) return true;
    return normaliseSearch(`${item.h1} ${item.title} ${item.slug} ${item.file} ${item.description}`).includes(needle);
  });
  const effectivePage = (item: PageContent) => state.draftPages[item.slug] || state.publishedPages[item.slug] || item;
  const pageStatus = (item: PageContent) => {
    const itemLockedBlocks = item.blocks.filter((block) => block.locked);
    const itemFullyLocked = item.blocks.length > 0 && itemLockedBlocks.length === item.blocks.length;
    const draft = state.draftPages[item.slug];
    const publishedItem = state.publishedPages[item.slug] || item;
    const hasDraftChanges = !!draft && JSON.stringify(draft) !== JSON.stringify(publishedItem);
    if (itemFullyLocked) return hasDraftChanges ? '🔒 Locked · draft changes need approval' : '🔒 Locked';
    if (hasDraftChanges) return itemLockedBlocks.length ? 'Draft changes · locked content' : 'Draft changes';
    if (itemLockedBlocks.length) return 'Published · locked content';
    return state.publishedPages[item.slug] ? 'Published in this browser' : 'Published';
  };
  const selectPage = (nextSlug: string) => { lastUndoTransaction.current = null; setSlug(nextSlug); setSelectedBlock(''); setPickerOpen(false); setPageSettingsOpen(false); setHistoryOpen(false); setChangesOpen(false); };
  const rememberUndo = (label = 'Undo draft edit', transactionKey?: string) => {
    const now = Date.now();
    // Coalesce one continuous editing transaction (for example adding a section
    // and then typing into it, or typing into one existing section) into a
    // single top-level Undo. The snapshot kept is the state before the whole
    // transaction, not a snapshot taken part-way through the text.
    if (transactionKey && lastUndoTransaction.current?.key === transactionKey && now - lastUndoTransaction.current.at < 10 * 60 * 1000) {
      lastUndoTransaction.current.at = now;
      return;
    }
    lastUndoTransaction.current = transactionKey ? { key: transactionKey, at: now } : null;
    setUndoStack((stack) => [{ kind: 'draft' as const, state: clone(state), label, slug }, ...stack].slice(0, 30));
  };

  if (!email) return <Gate onUnlock={(value) => { setEmail(value); const next = clone(state); audit(next, value, 'signed-in', 'cms', 'Approved editor signed in to the CMS'); saveCmsState(next); setState(clone(next));
    void fetchServerState().then((server) => { if (!server) { setNotice('CMS server not reachable yet; working from this browser copy. Drafts will sync once the server is deployed.'); return; }
      const merged = clone(next);
      for (const doc of server.documents) { serverRevs.current[`${doc.kind}:${doc.id}`] = doc.draftRev; publishedRevs.current[`${doc.kind}:${doc.id}`] = doc.publishedRev;
        if (doc.kind === 'page') { merged.draftPages[doc.id] = doc.draft as PageContent; merged.publishedPages[doc.id] = doc.published as PageContent; }
        else { const site = doc.draft as SiteDoc, pub = doc.published as SiteDoc;
          merged.navigationDraft = site.navigation; merged.languagesDraft = site.languages; merged.formsDraft = site.forms;
          merged.navigationPublished = pub.navigation; merged.languagesPublished = pub.languages; merged.formsPublished = pub.forms; } }
      if (server.media.length) merged.mediaLibrary = server.media;
      saveCmsState(merged); setState(clone(merged)); setNotice('Loaded drafts and published content from the CMS server.'); }); }} />;

  const addMediaFile = (file: File) => {
    if (hasLockedContent) { setNotice('Media cannot be added while a locked safeguarding page is selected. Choose an unlocked page first; changing this page needs approval.'); return; }
    if (!file.type.startsWith('image/')) { setNotice('That file is not an image. Choose a photo or picture.'); return; }
    if (file.size > 1500000) { setNotice('That image is over 1.5MB. Choose a smaller copy.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const next = clone(state);
      const mediaId = crypto.randomUUID();
      next.mediaLibrary = [{ id: mediaId, name: file.name, src: String(reader.result), alt: '', focalX: 50, focalY: 50, crop: '4:3', addedAt: new Date().toISOString() }, ...(next.mediaLibrary || [])];
      audit(next, email, 'draft-saved', 'media-library', `Added image ${file.name}`);
      commit(next, 'Photo added to the media library. Add alt text, choose crop/focus, then add it to the page.', undefined, slug, 'Undo photo add', `media:${mediaId}`);
      void uploadServerMedia(file, file.name).then((uploaded) => { if (!uploaded) return;
        setState((current) => { const updated = clone(current);
          updated.mediaLibrary = (updated.mediaLibrary || []).map((item) => item.id === mediaId ? { ...item, id: uploaded.id, src: uploaded.src } : item);
          saveCmsState(updated); return updated; });
        setNotice('Photo uploaded to the CMS media library on the server. Add alt text, then add it to the page.'); });
    };
    reader.readAsDataURL(file);
  };
  const commit = (next: CmsState, message: string, auditDetail?: string, auditTarget = slug, undoLabel: string | null = 'Undo draft edit', transactionKey?: string) => {
    if (undoLabel) rememberUndo(undoLabel, transactionKey);
    if (auditDetail) audit(next, email, 'draft-edited', auditTarget, auditDetail);
    saveCmsState(next); setState(clone(next)); setAutosavedAt(new Date().toLocaleTimeString('en-GB')); setNotice(message); syncDrafts(next, slug);
  };
  const updatePage = (updater: (draft: PageContent) => void, detail = 'Edited page draft', transactionKey?: string, undoLabel = 'Undo draft edit') => {
    rememberUndo(undoLabel, transactionKey);
    const next = clone(state);
    const before = clone(page);
    const draft = clone(page);
    updater(draft);
    if (hasLockedContent) {
      draft.title = before.title;
      draft.h1 = before.h1;
      draft.description = before.description;
      draft.reviewBy = before.reviewBy;
      draft.status = before.status;
      const beforeIds = new Set(before.blocks.map((block) => block.id));
      draft.blocks = draft.blocks.filter((block) => beforeIds.has(block.id));
      lockedBlocks.forEach((locked) => {
        const index = draft.blocks.findIndex((block) => block.id === locked.id);
        if (index >= 0) draft.blocks[index] = clone(locked);
        else draft.blocks.splice(Math.min(before.blocks.findIndex((block) => block.id === locked.id), draft.blocks.length), 0, clone(locked));
      });
      const lockedBefore = before.blocks.map((block, index) => block.locked ? index : -1).filter((index) => index >= 0);
      const lockedAfter = draft.blocks.map((block, index) => block.locked ? index : -1).filter((index) => index >= 0);
      if (JSON.stringify(lockedBefore) !== JSON.stringify(lockedAfter)) {
        const byId = new Map(draft.blocks.map((block) => [block.id, block]));
        draft.blocks = before.blocks.map((block) => byId.get(block.id) || block);
      }
      draft.media = draft.media.filter((media) => !lockedBlocks.some((block) => block.html.includes(media.src)) || before.media.some((item) => item.src === media.src && item.alt === media.alt));
    }
    next.draftPages[slug] = draft;
    const latest = next.audit[0];
    if (latest?.action === 'draft-edited' && latest.target === slug && Date.now() - new Date(latest.at).getTime() < 120000) {
      latest.at = new Date().toISOString();
      latest.detail = `${detail} on ${before.h1} (autosaved; repeated edits grouped)`;
    } else {
      audit(next, email, 'draft-edited', slug, `${detail} on ${before.h1}`);
    }
    saveCmsState(next); setState(clone(next)); setAutosavedAt(new Date().toLocaleTimeString('en-GB'));
    syncDrafts(next, slug); setNotice(hasLockedContent ? 'Autosaved draft. Locked safeguarding wording, page title and heading were kept unchanged.' : 'Autosaved draft. Preview is current; nothing is published yet.');
  };
  const saveDraft = () => {
    if (!hasPageChanges) { setNotice('No unpublished changes on this page, so there is no draft to save.'); return; }
    const next = clone(state);
    next.draftPages[slug] = clone(page);
    audit(next, email, 'draft-saved', slug, `Saved draft for ${page.h1}`);
    commit(next, 'Draft saved. It is not visible on the prototype until you publish.', undefined, slug, null);
    void recordCmsEvent('draft', 'pages');
  };
  const loadServerHistory = (forSlug = slug) => {
    setHistoryBusy(true);
    void fetchServerHistory('page', forSlug).then((history) => { setServerHistory(history); setHistoryBusy(false); });
  };
  const applyServerRollback = async (targetSlug: string, rev: number, label: string) => {
    const result = await rollbackServerDoc('page', targetSlug, rev);
    if (!result.ok || !result.doc) { setNotice(`Not rolled back: ${result.message || 'unknown error'} The published page is unchanged.`); return false; }
    if (result.draftRev) serverRevs.current[`page:${targetSlug}`] = result.draftRev;
    if (result.publishedRev) publishedRevs.current[`page:${targetSlug}`] = result.publishedRev;
    setState((current) => {
      const next = clone(current);
      // Page-scoped only: drafts on other pages (for example homepage and
      // Background) are preserved exactly as they were.
      next.publishedPages[targetSlug] = clone(result.doc as PageContent);
      if (result.draft) next.draftPages[targetSlug] = clone(result.draft as PageContent);
      audit(next, email, 'restored', targetSlug, `${label}: rolled back to server revision ${rev} as revision ${result.publishedRev}`);
      saveCmsState(next);
      return next;
    });
    setSelectedBlock('');
    setNotice(`${label} done. The published page now matches server revision ${rev} (published as revision ${result.publishedRev}). Drafts on other pages were not touched.`);
    loadServerHistory(targetSlug);
    return true;
  };
  const publish = () => {
    if (!hasPageChanges && !hasGlobalChanges) { setNotice('No unpublished changes, so there is nothing to publish.'); return; }
    const problems: string[] = validatePage(page);
    if (page.media.some((media) => !media.alt.trim())) problems.push('Every image needs alt text before publishing.');
    lockedBlocks.forEach((locked) => {
      const current = page.blocks.find((block) => block.id === locked.id);
      if (!current || current.html !== locked.html || current.type !== locked.type || !current.locked) problems.push('Locked safeguarding/crisis wording has changed and cannot be published from this editor.');
    });
    if (hasLockedContent && (page.title !== sourcePage.title || page.h1 !== sourcePage.h1)) problems.push('The title and heading of a page with locked safeguarding content need approval before publishing.');
    const validFiles = new Set(content.pages.map((item) => item.file));
    const navHrefs = nav.flatMap((item) => [item.href, ...(item.groups?.flatMap((group) => group.links.map(([, href]) => href)) || [])]);
    if (!navHrefs.includes('safeguarding-policies.html') && !content.navigation.some((item) => item.href === 'safeguarding-policies.html')) problems.push('Safeguarding must remain reachable from navigation or the footer.');
    if (nav.some((item) => !validFiles.has(item.href) || item.groups?.some((group) => group.links.some(([, href]) => !validFiles.has(href))))) problems.push('Navigation contains a destination that is not a prototype page.');
    if (problems.length) { setNotice(`Not published: ${problems.join(' ')}`); return; }
    const publishSlug = slug;
    const publishPage = clone(page);
    // Cancel any debounced draft sync still pending: it captured an older
    // draft, and if it fired after publishing it would save that older
    // draft back over the just-published page (resurrecting a diff and
    // potentially dropping a newly added section from the draft). The
    // publish request itself carries the latest page, drafts included.
    window.clearTimeout(syncTimer.current);
    const previousRev = publishedRevs.current[`page:${publishSlug}`];
    const baseDraftRev = serverRevs.current[`page:${publishSlug}`];
    setNotice('Publishing to the CMS server…');
    void (async () => {
      // Server first: local published state only moves once the server has
      // accepted, so the editor can never claim published while visitors
      // still see the old page (or the reverse after an undo).
      const result = await publishServerDoc('page', publishSlug, publishPage, baseDraftRev);
      if (!result.ok) {
        setNotice(result.conflict
          ? 'Not published: someone else saved a newer draft on the server. Reload the CMS, check their draft, then publish again. Nothing changed for visitors.'
          : `Not published on the server: ${result.message || 'unknown error'} Nothing changed for visitors; your draft is kept.`);
        return;
      }
      if (result.draftRev) serverRevs.current[`page:${publishSlug}`] = result.draftRev;
      if (result.publishedRev) publishedRevs.current[`page:${publishSlug}`] = result.publishedRev;
      if (hasGlobalChanges) {
        const siteResult = await publishServerDoc('site', 'site', { navigation: nav, languages, forms: state.formsDraft || state.formsPublished || {}, site: content.site } satisfies SiteDoc, serverRevs.current['site:site']);
        if (siteResult.draftRev) serverRevs.current['site:site'] = siteResult.draftRev;
        if (siteResult.publishedRev) publishedRevs.current['site:site'] = siteResult.publishedRev;
        if (!siteResult.ok) setNotice(`Page published (server revision ${result.publishedRev}), but menus/languages/forms were not: ${siteResult.message || 'unknown error'}`);
      }
      setState((current) => {
        const next = clone(current);
        next.history.unshift({ at: new Date().toISOString(), label: `Before publishing ${publishPage.h1}`, state: snapshot(next) });
        next.publishedPages[publishSlug] = clone(publishPage);
        next.draftPages[publishSlug] = clone(publishPage);
        if (next.navigationDraft) next.navigationPublished = clone(next.navigationDraft);
        if (next.languagesDraft) next.languagesPublished = clone(next.languagesDraft);
        if (next.formsDraft) next.formsPublished = clone(next.formsDraft);
        audit(next, email, 'published', publishSlug, `Published improved twin server revision ${result.publishedRev} for ${publishPage.h1}; live/twin unchanged`);
        saveCmsState(next);
        return next;
      });
      lastUndoTransaction.current = null;
      if (previousRev) setUndoStack((stack) => [{ kind: 'publish' as const, label: 'Undo publish', slug: publishSlug, previousRev }, ...stack].slice(0, 30));
      setNotice(`Published to the improved twin (server revision ${result.publishedRev}). Live 123 Reg site unchanged. Undo publish rolls the server back to revision ${previousRev ?? '—'}.`);
      void recordCmsEvent('publish', 'pages');
    })();
  };
  const undo = () => {
    const [previous, ...rest] = undoStack;
    if (previous?.kind === 'publish') {
      // Undo publish is a server rollback of that page only, never a local
      // snapshot restore: local-only undo left the marker public while the
      // editor claimed it was undone, and snapshot restore would have
      // clobbered unrelated drafts on other pages.
      setUndoStack(rest);
      void applyServerRollback(previous.slug, previous.previousRev, 'Undo publish').then((ok) => {
        if (!ok) setUndoStack((stack) => [previous, ...stack]);
      });
      void recordCmsEvent('undo', 'pages');
      return;
    }
    if (previous?.kind === 'draft') {
      const next = clone(state);
      const restoredDraft = previous.state.draftPages[previous.slug] || previous.state.publishedPages[previous.slug]
        || content.pages.find((item) => item.slug === previous.slug);
      if (restoredDraft) next.draftPages[previous.slug] = clone(restoredDraft);
      audit(next, email, 'undone', previous.slug, `Undid: ${previous.label.replace(/^Undo /, '')}`);
      lastUndoTransaction.current = null;
      saveCmsState(next); setState(clone(next)); setUndoStack(rest); setSelectedBlock('');
      setNotice(`${previous.label} done. The draft on this page was restored and synced; other pages' drafts were not touched.`);
      syncDrafts(next, previous.slug);
      void recordCmsEvent('undo', 'pages');
      return;
    }
    setNotice('Nothing to undo. Use History to roll the published page back to an earlier server revision.');
  };
  const restore = (index: number) => {
    const item = state.history[index];
    if (!item) return;
    const next = clone(state);
    const restoredDraft = item.state.draftPages[slug] || item.state.publishedPages[slug];
    if (restoredDraft) next.draftPages[slug] = clone(restoredDraft);
    audit(next, email, 'restored', slug, `Restored ${item.label} as draft`);
    commit(next, 'Earlier version restored as this page\u2019s draft only. It is not published; publish if you want visitors to see it. Other pages\u2019 drafts were not touched.', undefined, slug, 'Undo restore');
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'bcs-react-cms-prototype-export.json'; a.click();
    URL.revokeObjectURL(url);
    const next = clone(state); audit(next, email, 'exported', 'cms', 'Exported prototype CMS JSON'); commit(next, 'CMS JSON exported.', undefined, slug, null);
  };
  const reset = () => {
    if (!window.confirm('Reset all local CMS drafts, published snapshots, history and audit in this browser?')) return;
    const next: CmsState = { version: 1, draftPages: {}, publishedPages: {}, history: [], audit: [] };
    audit(next, email, 'reset', 'cms', 'Reset local prototype CMS');
    commit(next, 'Local CMS reset to extracted published content.', undefined, slug, 'Undo reset');
  };

  const published = state.publishedPages[slug] || sourcePage;
  const diff: string[] = [];
  if (page.title !== published.title) diff.push(`Page title: “${snippet(published.title, 90)}” → “${snippet(page.title, 90)}”`);
  if (page.h1 !== published.h1) diff.push(`Main heading: “${snippet(published.h1, 90)}” → “${snippet(page.h1, 90)}”`);
  if (page.description !== published.description) diff.push(`Search description: “${snippet(published.description)}” → “${snippet(page.description)}”`);
  if (page.reviewBy !== published.reviewBy) diff.push(`Review date: ${published.reviewBy} → ${page.reviewBy}`);
  if (page.status !== published.status) diff.push(`Status: ${published.status} → ${page.status}`);
  const publishedById = new Map(published.blocks.map((block) => [block.id, block]));
  const currentById = new Map(page.blocks.map((block) => [block.id, block]));
  page.blocks.forEach((block, index) => {
    const old = publishedById.get(block.id);
    if (!old) diff.push(`Added section “${plainBlockName(block)}”: “${snippet(block.html)}”`);
    else if (block.html !== old.html) diff.push(`Section “${plainBlockName(block)}” changed: “${snippet(old.html)}” → “${snippet(block.html)}”`);
    else if (published.blocks[index]?.id !== block.id) diff.push(`Section “${plainBlockName(block)}” moved: “${snippet(block.html, 90)}”`);
  });
  published.blocks.forEach((block) => { if (!currentById.has(block.id)) diff.push(`Removed section “${plainBlockName(block)}”: “${snippet(block.html)}”`); });
  page.media.forEach((media, index) => {
    const old = published.media[index];
    if (!old) diff.push(`Added image ${index + 1}: ${media.alt || '(no alt text)'}`);
    else if (media.src !== old.src || media.alt !== old.alt) diff.push(`Image ${index + 1} changed: alt “${old.alt || '(empty)'}” → “${media.alt || '(empty)'}”`);
  });
  if (state.navigationDraft && JSON.stringify(state.navigationDraft) !== JSON.stringify(state.navigationPublished || content.navigation)) diff.push(`Navigation changed: ${state.navigationDraft.map((item) => item.label).join(', ')}`);
  if (state.formsDraft) Object.values(state.formsDraft).filter((item) => JSON.stringify(item) !== JSON.stringify(state.formsPublished?.[item.id] || uniqueForms.find((candidate) => candidate.id === item.id))).forEach((item) => diff.push(`Form “${item.id}” changed: mode ${item.mode}; Google Form ${item.googleFormUrl || 'none'}; checking proof ${item.proofPending ? 'pending' : 'not pending'}; submit button “${item.submitLabel}”; fields ${item.fields.map((field) => field.label).join(', ')}`));
  if (state.languagesDraft && JSON.stringify(state.languagesDraft) !== JSON.stringify(state.languagesPublished || content.languages)) diff.push(`Languages changed: ${state.languagesDraft.map((item) => `${item.englishName} (${item.nativeName})`).join(', ')}`);

  const selectedIndex = page.blocks.findIndex((block) => block.id === selectedBlock);
  const selected = selectedIndex >= 0 ? page.blocks[selectedIndex] : undefined;
  const drawerOpen = pageSettingsOpen || !!selected;
  const tabLabels: Record<Tab, string> = { pages: 'Pages', media: 'Photos', navigation: 'Menus', forms: 'Forms', languages: 'Languages', audit: 'Activity' };

  return (
    <main id="main" className="admin-shell cms-shell">
      <header className="cms-topbar" inert={drawerOpen}>
        <div className="cms-title">
          <p className="eyebrow">Approved editors · Google verified</p>
          <h1>Content studio</h1>
          <p className="cms-subtitle">Choose a page, tap a section on the page, and edit just that section.</p>
        </div>
        <div className="cms-top-actions">
          <span className="cms-email">{email}</span>
          <button type="button" onClick={undo} disabled={!undoStack.length}>{undoStack[0]?.label || 'Undo'}</button>
          <button type="button" onClick={() => { setHistoryOpen((open) => !open); if (!historyOpen) loadServerHistory(); }} aria-expanded={historyOpen}><History size={18} /> History</button>
          <button type="button" onClick={() => { signOut(); setEmail(''); }}>Sign out</button>
        </div>
      </header>

      <section className="cms-statusbar" aria-label="Draft and publishing status" inert={drawerOpen}>
        <div>
          <strong>{diff.length ? 'Draft changes' : 'Published'}</strong>
          <span>{diff.length ? `${diff.length} unpublished ${diff.length === 1 ? 'change' : 'changes'} on ${page.h1}.` : `${page.h1} matches the published improved twin.`}{autosavedAt ? ` Autosaved ${autosavedAt}.` : ''}</span>
        </div>
        <div className="cms-status-actions">
          <button type="button" disabled={!diff.length} aria-expanded={changesOpen} onClick={() => setChangesOpen((open) => !open)}>View changes</button>
          <button type="button" disabled={!hasPageChanges || isFullyLockedPage} title={isFullyLockedPage ? 'Locked safeguarding page — approval required' : !hasPageChanges ? 'No unpublished changes on this page' : undefined} onClick={saveDraft}>Save draft</button>
          <button className="primary-action" type="button" disabled={!diff.length} title={!diff.length ? 'No unpublished changes to publish' : undefined} onClick={() => setPublishOpen(true)}>Publish</button>
        </div>
      </section>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {changesOpen && diff.length > 0 && (
        <section className="publish-diff" aria-labelledby="diff-title">
          <h2 id="diff-title">Changes waiting to publish</h2>
          <ul>{diff.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="fine">Publishing updates the improved twin from the CMS server. It does not change the live 123 Reg website or preserved twin.</p>
        </section>
      )}
      {historyOpen && (
        <section className="cms-history admin-panel" aria-labelledby="history-title">
          <div className="cms-panel-head"><h2 id="history-title">History</h2><button type="button" aria-label="Close history" onClick={() => setHistoryOpen(false)}><X size={20} /></button></div>
          <p className="cms-help">Server revisions are what visitors have actually seen. Rolling back publishes that earlier version again as a new revision, for this page only; drafts on other pages are preserved. Browser snapshots below only restore this page as a draft.</p>
          {historyBusy ? <p role="status">Loading server history…</p> : serverHistory ? (
            serverHistory.length ? <ul className="history-list">{serverHistory.map((item) => (
              <li key={item.id}><span>{new Date(item.created_at).toLocaleString('en-GB')} — revision {item.rev} · {item.action} · {item.actor}</span>
              <button type="button" disabled={item.rev === publishedRevs.current[`page:${slug}`]} onClick={() => void applyServerRollback(slug, item.rev, `Rollback to revision ${item.rev}`)}>{item.rev === publishedRevs.current[`page:${slug}`] ? 'Published now' : 'Roll back'}</button></li>
            ))}</ul> : <p>No server revisions yet for this page.</p>
          ) : <p>Server history could not be loaded. Browser snapshots are still available below.</p>}
          {state.history.length > 0 && <><h3>Browser snapshots (draft only)</h3><ul className="history-list">{state.history.map((item, index) => <li key={item.at + index}><span>{new Date(item.at).toLocaleString('en-GB')} — {item.label}</span><button type="button" onClick={() => restore(index)}>Restore as draft</button></li>)}</ul></>}
        </section>
      )}

      <nav className="admin-tabs cms-tabs" aria-label="CMS sections" inert={drawerOpen}>
        {(['pages','media','navigation','forms','languages','audit'] as Tab[]).map((item) => (
          <button key={item} type="button" aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item === 'pages' ? <FileText size={18} /> : item === 'media' ? <Image size={18} /> : item === 'navigation' ? <ListTree size={18} /> : item === 'forms' ? <ClipboardList size={18} /> : item === 'languages' ? <Languages size={18} /> : <ScrollText size={18} />} {tabLabels[item]}</button>
        ))}
      </nav>

      {tab === 'pages' && (
        <div className={`cms-workspace ${drawerOpen ? 'has-drawer' : ''}`}>
          <section className="cms-preview-column" aria-labelledby="preview-title" inert={drawerOpen}>
            <div className="cms-pagebar">
              <button type="button" className="cms-page-picker-button" onClick={() => setPickerOpen(true)} aria-haspopup="dialog">
                <span><small>Editing page</small><strong>{page.h1}</strong><small>{pageStatus(sourcePage)}</small></span>
                <span className="cms-change-page"><Search size={18} /> Change page</span>
              </button>
              <div className="cms-preview-toggle" aria-label="Preview size">
                <button type="button" aria-pressed={previewWidth === 'phone'} onClick={() => setPreviewWidth('phone')}>Phone</button>
                <button type="button" aria-pressed={previewWidth === 'desktop'} onClick={() => setPreviewWidth('desktop')}>Desktop</button>
              </div>
            </div>
            <div className="preview-head cms-preview-head">
              <h2 id="preview-title"><Eye size={22} /> Page preview</h2>
              <button type="button" onClick={() => { setSelectedBlock(''); setPageSettingsOpen(true); }}>Page settings</button>
            </div>
            <p className="cms-tap-help"><strong>Tap a section to edit it.</strong> Links and buttons in this preview select their section instead of taking you away.</p>
            {hasLockedContent && <p className="locked-note">🔒 Some wording on this page is locked because it covers safeguarding, crisis help, consent or privacy. You can read it in the preview, but changing it needs approval so it cannot be altered by accident.</p>}
            <div className={`preview-frame preview-${previewWidth}`}>
              <PageView key={slug} sourcePage={sourcePage} previewPage={page} selectedBlockId={selectedBlock} onSelectBlock={(id) => { setPageSettingsOpen(false); setSelectedBlock(id); }} />
            </div>
            <div className="cms-add-row">
              <button type="button" disabled={hasLockedContent} title={hasLockedContent ? 'Adding sections to a page with locked safeguarding content needs approval' : undefined} onClick={() => { const blockId = `${slug}-block-${Date.now()}`; updatePage((draft) => { draft.blocks.push({ id: blockId, type: 'richText', html: '<h2>New section</h2><p>Write in plain English.</p>', locked: false, reviewStatus: 'needs-approval' }); }, 'Added text section', `block:${blockId}`, 'Undo new section'); setPageSettingsOpen(false); setSelectedBlock(blockId); }}>＋ Add a text section</button>
              <a href={page.file} target="_blank" rel="noreferrer">Open published page</a>
            </div>
          </section>

          {drawerOpen && (
            <aside className="cms-drawer" aria-labelledby="drawer-title">
              <div className="cms-drawer-head">
                <div>
                  <p className="eyebrow">{pageSettingsOpen ? 'Page settings' : selected?.locked ? 'Locked section' : 'Edit section'}</p>
                  <h2 id="drawer-title">{pageSettingsOpen ? page.h1 : selected ? plainBlockName(selected) : ''}</h2>
                  {!pageSettingsOpen && selected && <p className="cms-help">Section {selectedIndex + 1} of {page.blocks.length} · {selected.locked ? 'Locked — approval required' : 'Draft saves automatically'}</p>}
                  <p className="cms-help cms-drawer-status">{diff.length ? `${diff.length} unpublished ${diff.length === 1 ? 'change' : 'changes'} on ${page.h1}.` : `${page.h1} matches the published improved twin.`}{autosavedAt ? ` Autosaved ${autosavedAt}.` : ''}</p>
                </div>
                <button type="button" className="cms-close" aria-label="Close editor" onClick={() => { setSelectedBlock(''); setPageSettingsOpen(false); }}><X size={22} /></button>
              </div>

              {pageSettingsOpen ? (
                <div className="cms-settings">
                  {hasLockedContent && <p className="locked-note">🔒 This page contains locked safeguarding, crisis, consent or privacy content. Its title, heading, search description and review date cannot be changed here; request approval instead.</p>}
                  <label>Page title{hasLockedContent ? ' 🔒 locked' : ''}<input disabled={hasLockedContent} value={page.title} onChange={(e) => updatePage((draft) => { draft.title = e.target.value; }, 'Edited page title', `${slug}:title`)} /></label>
                  <label>Main heading{hasLockedContent ? ' 🔒 locked' : ''}<input disabled={hasLockedContent} value={page.h1} onChange={(e) => updatePage((draft) => { draft.h1 = e.target.value; }, 'Edited page heading', `${slug}:h1`)} /></label>
                  <label>Search description{hasLockedContent ? ' 🔒 locked' : ''}<textarea disabled={hasLockedContent} rows={4} value={page.description} onChange={(e) => updatePage((draft) => { draft.description = e.target.value; }, 'Edited search description', `${slug}:description`)} /></label>
                  <label>Review by{hasLockedContent ? ' 🔒 locked' : ''}<input disabled={hasLockedContent} type="date" value={page.reviewBy} onChange={(e) => updatePage((draft) => { draft.reviewBy = e.target.value; }, 'Edited review date', `${slug}:reviewBy`)} /></label>
                  <label>Status<select disabled={hasLockedContent} value={page.status} onChange={(e) => updatePage((draft) => { draft.status = e.target.value as PageContent['status']; }, 'Edited page status', `${slug}:status`)}><option value="published">Published</option><option value="draft">Draft</option></select></label>
                </div>
              ) : selected?.locked ? (
                <div className="cms-locked-editor">
                  <p className="locked-note">🔒 This section is locked. {selected.lockReason || 'It contains safeguarding, crisis, consent or privacy wording that must not change by accident.'}</p>
                  <p>You can read it here and in the page preview. If it needs changing, request approval and the request will be recorded in Activity.</p>
                  <div className="locked-preview" dangerouslySetInnerHTML={{ __html: selected.html }} />
                  <button type="button" onClick={() => { const next = clone(state); audit(next, email, 'approval-requested', selected.id, `Approval requested for locked section “${plainBlockName(selected)}” on ${slug}`); commit(next, 'Approval request recorded in Activity. Locked wording was not changed.', undefined, slug, null); }}>Request approval to change</button>
                </div>
              ) : selected ? (
                <>
                  <EditorBoundary key={`${slug}-${selected.id}`} fallback={(
                    <div className="structured-editor">
                      <p className="cms-help" role="alert">The section editor hit a problem, so here is a plain text box instead. Nothing was lost; your draft is still saved.</p>
                      <textarea aria-label="Section text editor" rows={8} defaultValue={selected.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()} onBlur={(event) => updatePage((draft) => { draft.blocks[selectedIndex].html = `<p>${event.target.value.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`; }, `Edited section “${plainBlockName(selected)}”`, `block:${selected.id}`, 'Undo section edit')} />
                      <button type="button" onClick={() => window.location.reload()}>Reload editor</button>
                    </div>
                  )}>
                    {isSimpleRichHtml(selected.html)
                      ? <RichTextEditor key={`${slug}-${selected.id}`} html={selected.html} onChange={(html) => updatePage((draft) => { draft.blocks[selectedIndex].html = html; }, `Edited section “${plainBlockName(selected)}”`, `block:${selected.id}`, 'Undo section edit')} />
                      : <StructuredSectionEditor key={`${slug}-${selected.id}`} html={selected.html} onChange={(html) => updatePage((draft) => { draft.blocks[selectedIndex].html = html; }, `Edited section “${plainBlockName(selected)}”`, `block:${selected.id}`, 'Undo section edit')} />}
                  </EditorBoundary>
                  <details className="cms-more-actions">
                    <summary>More actions</summary>
                    <div className="cms-more-grid">
                      <button type="button" disabled={selectedIndex === 0} onClick={() => updatePage((draft) => { const [item] = draft.blocks.splice(selectedIndex, 1); draft.blocks.splice(selectedIndex - 1, 0, item); }, `Moved section “${plainBlockName(selected)}” up`)}>Move up</button>
                      <button type="button" disabled={selectedIndex === page.blocks.length - 1} onClick={() => updatePage((draft) => { const [item] = draft.blocks.splice(selectedIndex, 1); draft.blocks.splice(selectedIndex + 1, 0, item); }, `Moved section “${plainBlockName(selected)}” down`)}>Move down</button>
                      <button type="button" className="danger-action" onClick={() => { if (!window.confirm(`Delete the section “${plainBlockName(selected)}” from the draft? You can undo afterwards.`)) return; updatePage((draft) => { draft.blocks.splice(selectedIndex, 1); }, `Deleted section “${plainBlockName(selected)}”`); setSelectedBlock(''); }}>Delete section</button>
                    </div>
                    <details className="cms-advanced">
                      <summary>Advanced page code</summary>
                      <p className="cms-help">Only use this if you understand HTML. The ordinary editor above keeps layout, cards, photos and links safely in place.</p>
                      <textarea aria-label="Advanced page code" rows={8} value={selected.html} onChange={(event) => updatePage((draft) => { draft.blocks[selectedIndex].html = event.target.value; }, `Edited advanced code for “${plainBlockName(selected)}”`, `block:${selected.id}:advanced`, 'Undo section edit')} />
                    </details>
                  </details>
                  <button type="button" className="primary-action cms-done" onClick={() => setSelectedBlock('')}>Done</button>
                </>
              ) : null}
            </aside>
          )}
        </div>
      )}

      {pickerOpen && (
        <div className="cms-sheet-backdrop" role="presentation" onClick={() => setPickerOpen(false)}>
          <section className="cms-page-sheet" role="dialog" aria-modal="true" aria-labelledby="page-picker-title" onClick={(event) => event.stopPropagation()}>
            <div className="cms-panel-head">
              <div><p className="eyebrow">Choose a page</p><h2 id="page-picker-title">Which page do you want to edit?</h2></div>
              <button type="button" aria-label="Close page picker" onClick={() => setPickerOpen(false)}><X size={22} /></button>
            </div>
            <label className="cms-search-label">Search pages<input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try Children, Donate or safeguarding" /></label>
            <p className="fine" role="status">Showing {filteredPages.length} of {content.pages.length} pages.</p>
            <div className="page-list-scroll cms-page-list">
              {filteredPages.map((p) => { const effective = effectivePage(p); return (
                <button key={p.slug} type="button" aria-current={slug === p.slug ? 'page' : undefined} onClick={() => selectPage(p.slug)}>
                  <strong>{effective.h1}</strong><span>{plural(effective.blocks.length, 'section')} · {pageStatus(p)}</span>
                </button>
              ); })}
              {!filteredPages.length && <p className="page-list-empty">No pages match “{query}”. Try a heading or filename such as safeguarding-policies.html.</p>}
            </div>
          </section>
        </div>
      )}

      {tab === 'media' && (
        <section className="admin-panel">
          <h2>Photos on {page.h1}</h2>
          <div
            className={`media-dropzone ${hasLockedContent ? 'is-locked' : ''}`}
            aria-disabled={hasLockedContent || undefined}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (hasLockedContent) { setNotice('Media cannot be added while a locked safeguarding page is selected. Choose an unlocked page first; changing this page needs approval.'); return; } const file = event.dataTransfer.files[0]; if (file) addMediaFile(file); }}
          >
            <h3>Add a photo</h3>
            {hasLockedContent ? <p className="locked-note">🔒 This page contains locked safeguarding content, so photos cannot be chosen or added here. Select an unlocked page to add media; changing this page needs approval.</p> : <p>Drag and drop an image here, or choose one from this phone or computer. It uploads to the CMS photo library on the server.</p>}
            <label className={`upload-button ${hasLockedContent ? 'is-disabled' : ''}`}>Choose or take a photo<input disabled={hasLockedContent} type="file" accept="image/*" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) addMediaFile(file); event.target.value = ''; }} /></label>
          </div>
          {(state.mediaLibrary || []).length > 0 && <div className="media-editor-grid">{(state.mediaLibrary || []).map((media, index) => (
            <article key={media.id}>
              <MediaCropper src={media.src} crop={media.crop} focalX={media.focalX} focalY={media.focalY} onChange={({ focalX, focalY }) => { const next = clone(state); next.mediaLibrary![index].focalX = focalX; next.mediaLibrary![index].focalY = focalY; commit(next, 'Media focus autosaved.', `Changed media focus for ${media.name}`, 'media-library', 'Undo media edit', `media:${media.id}`); }} />
              <strong>{media.name}</strong>
              <label>Alt text (required)<input value={media.alt} onChange={(e) => { const next = clone(state); next.mediaLibrary![index].alt = e.target.value; commit(next, 'Media alt text autosaved.', `Changed alt text for ${media.name}`, 'media-library', 'Undo media edit', `media:${media.id}`); }} /></label>
              <label>Crop<select value={media.crop} onChange={(e) => { const next = clone(state); next.mediaLibrary![index].crop = e.target.value; commit(next, 'Media crop autosaved.', `Changed crop for ${media.name}`, 'media-library', 'Undo media edit', `media:${media.id}`); }}><option>16:9</option><option>4:3</option><option>1:1</option><option>3:4</option></select></label>
              <button type="button" disabled={!media.alt.trim() || hasLockedContent} title={hasLockedContent ? 'Adding media to a locked safeguarding page needs approval' : undefined} onClick={() => { const blockId = `${slug}-media-${Date.now()}`; updatePage((draft) => { draft.blocks.push({ id: blockId, type: 'media', html: `<section class="band"><div class="wrap"><img src="${media.src}" alt="${media.alt.replaceAll('"', '&quot;')}" style="width:100%;aspect-ratio:${media.crop.replace(':', '/')};object-fit:cover;object-position:${media.focalX}% ${media.focalY}%"></div></section>`, locked: false, reviewStatus: 'needs-approval' }); draft.media.push({ src: media.src, alt: media.alt }); }, 'Added photo section', `block:${blockId}`, 'Undo photo section'); }}>Add to this page</button>
            </article>
          ))}</div>}
          <p>Alt text is required before publishing. Photos already on the page keep their current web address unless you replace them. New uploads are stored in the CMS photo library.</p>
          <div className="media-editor-grid">
            {page.media.map((media, index) => { const mediaLocked = lockedBlocks.some((block) => block.html.includes(media.src)); return (
              <article key={media.src + index} className={mediaLocked ? 'is-locked' : ''}>{mediaLocked && <p className="locked-note">🔒 This image is inside locked content and cannot be replaced here.</p>}
                <img src={media.src} alt="" loading="lazy" />
                <label>Image URL<input disabled={mediaLocked} value={media.src} onChange={(e) => updatePage((draft) => { const old = draft.media[index].src; draft.media[index].src = e.target.value; draft.blocks.forEach((block) => { if (!block.locked) block.html = block.html.split(old).join(e.target.value); }); }, 'Edited image URL', `${slug}:media-url:${index}`)} /></label>
                <label>Alt text<input disabled={mediaLocked} value={media.alt} onChange={(e) => updatePage((draft) => { const old = draft.media[index].alt; draft.media[index].alt = e.target.value; if (old) draft.blocks.forEach((block) => { if (!block.locked) block.html = block.html.split(`alt="${old}"`).join(`alt="${e.target.value.replaceAll('"', '&quot;')}"`); }); }, 'Edited image alt text', `${slug}:media-alt:${index}`)} /></label>
              </article>
            ); })}
          </div>
          <div className="admin-actions"><button type="button" disabled={!hasPageChanges || isFullyLockedPage} title={isFullyLockedPage ? 'Locked safeguarding page — approval required' : !hasPageChanges ? 'No unpublished changes on this page' : undefined} onClick={saveDraft}>Save draft</button><button className="primary-action" type="button" disabled={!diff.length} title={!diff.length ? 'No unpublished changes to publish' : undefined} onClick={() => setPublishOpen(true)}>Publish</button></div>
        </section>
      )}

      {tab === 'navigation' && (
        <section className="admin-panel">
          <h2>Navigation</h2><p>Top-level labels and destinations. Mega-menu groups remain structured data; edit group links as “Label | file.html”, one per line.</p>
          {nav.map((item, index) => (
            <article className="nav-editor" key={index}>
              <label>Label<input value={item.label} onChange={(e) => { const next = clone(state); const draft = clone(nav); draft[index].label = e.target.value; next.navigationDraft = draft; commit(next, 'Navigation draft updated.', 'Edited navigation draft', 'navigation', 'Undo navigation edit', `navigation:${index}:label`); }} /></label>
              <label>Destination<input value={item.href} onChange={(e) => { const next = clone(state); const draft = clone(nav); draft[index].href = e.target.value; next.navigationDraft = draft; commit(next, 'Navigation draft updated.', 'Edited navigation draft', 'navigation', 'Undo navigation edit', `navigation:${index}:href`); }} /></label>
              {item.groups?.map((group, groupIndex) => (
                <label key={group.label}>{group.label} links<textarea rows={6} value={group.links.map(([label, href]) => `${label} | ${href}`).join('\n')} onChange={(e) => {
                  const next = clone(state); const draft = clone(nav);
                  draft[index].groups![groupIndex].links = e.target.value.split('\n').filter(Boolean).map((line) => { const [label, href] = line.split('|').map((part) => part.trim()); return [label || '', href || ''] as [string, string]; });
                  next.navigationDraft = draft; commit(next, 'Navigation draft updated.', 'Edited navigation draft', 'navigation', 'Undo navigation edit', `navigation:${index}:group:${groupIndex}`);
                }} /></label>
              ))}
            </article>
          ))}
          <div className="admin-actions"><button className="primary-action" type="button" disabled={!diff.length} title={!diff.length ? 'No unpublished changes to publish' : undefined} onClick={() => setPublishOpen(true)}>Publish</button></div>
        </section>
      )}

      {tab === 'forms' && (
        <section className="admin-panel">
          <h2>Forms</h2>
          <p>Contact, Child referral, Feedback and Training enquiry render as native Bereavement Care forms. They are not proved until the charity Apps Script endpoint is deployed and Dave or the office confirms admin inbox arrival for each form, so checking wording and Google Form fallback links stay on the public pages. Answers are emailed to the charity admin inbox; Jon has no response access. Volunteer and membership have no rendered form config. Consent and safeguarding fields are locked.</p>
          <label>Form<select value={formId} onChange={(e) => setFormId(e.target.value)}>{uniqueForms.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}</select></label>
          <label>Submit button<input value={form.submitLabel} onChange={(e) => { const next = clone(state); const draft = clone(form); draft.submitLabel = e.target.value; next.formsDraft = { ...(next.formsDraft || {}), [formId]: draft }; commit(next, 'Form draft updated.', `Edited ${formId} form draft`, formId, 'Undo form edit', `form:${formId}:submit`); }} /></label>
          {form.fields.map((field, index) => (
            <div className="form-field-editor" key={field.name}>
              <strong>{field.name}</strong><span>{field.type}{field.locked ? ' · 🔒 locked' : ''}</span>
              <label>Label<input disabled={field.locked} value={field.label} onChange={(e) => { const next = clone(state); const draft = clone(form); draft.fields[index].label = e.target.value; next.formsDraft = { ...(next.formsDraft || {}), [formId]: draft }; commit(next, 'Form draft updated.', `Edited ${formId} form draft`, formId, 'Undo form edit', `form:${formId}:field:${index}:label`); }} /></label>
              <label className="check-label"><input type="checkbox" disabled={field.locked} checked={field.required} onChange={(e) => { const next = clone(state); const draft = clone(form); draft.fields[index].required = e.target.checked; next.formsDraft = { ...(next.formsDraft || {}), [formId]: draft }; commit(next, 'Form draft updated.', `Edited ${formId} form draft`, formId, 'Undo form edit', `form:${formId}:field:${index}:required`); }} /> Required</label>
            </div>
          ))}
          <div className="admin-actions"><button className="primary-action" type="button" disabled={!diff.length} title={!diff.length ? 'No unpublished changes to publish' : undefined} onClick={() => setPublishOpen(true)}>Publish</button></div>
        </section>
      )}

      {tab === 'languages' && (
        <section className="admin-panel">
          <h2>Languages</h2><p>Draft, native-speaker-unchecked. The English-service/no-translators notice is locked. No live homepage relink or announcement is made by this CMS.</p>
          {languages.map((language, index) => (
            <article className="language-editor" key={language.code}>
              <strong>{language.englishName} ({language.code})</strong>
              <label>Native name<input value={language.nativeName} onChange={(e) => { const next = clone(state); const draft = clone(languages); draft[index].nativeName = e.target.value; next.languagesDraft = draft; commit(next, 'Language draft updated.', 'Edited languages draft', 'languages', 'Undo language edit', `language:${language.code}:nativeName`); }} /></label>
              <label>Native language route<input value={language.portalUrl} onChange={(e) => { const next = clone(state); const draft = clone(languages); draft[index].portalUrl = e.target.value; next.languagesDraft = draft; commit(next, 'Language draft updated.', 'Edited languages draft', 'languages', 'Undo language edit', `language:${language.code}:portalUrl`); }} /></label>
              <label>Locked notice<textarea disabled rows={3} value={language.lockedNotice} /></label>
            </article>
          ))}
          <div className="admin-actions"><button className="primary-action" type="button" disabled={!diff.length} title={!diff.length ? 'No unpublished changes to publish' : undefined} onClick={() => setPublishOpen(true)}>Publish</button></div>
        </section>
      )}

      {tab === 'audit' && (
        <section className="admin-panel">
          <h2>Activity</h2>
          {state.audit.length ? <ol className="audit-list">{state.audit.map((event) => <li key={event.id}><strong>{event.action}</strong><span>{new Date(event.at).toLocaleString('en-GB')} · {event.actor} · {event.target}</span><p>{event.detail}</p></li>)}</ol> : <p>No CMS actions yet.</p>}
          <div className="admin-actions"><button type="button" onClick={exportJson}>Export backup JSON</button><button type="button" onClick={reset}>Reset browser copy</button></div>
        </section>
      )}
      <PublishDialog open={publishOpen} diff={diff} onOpenChange={setPublishOpen} onConfirm={publish} />
    </main>
  );
}
