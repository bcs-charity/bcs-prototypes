import { content } from '../content';
import type { CmsState, FormConfig, LanguageContent, NavItem, PageContent } from '../content/types';
import { normalizePublishedPage, rewriteBookPrice, rewriteChristmasAsset, rewriteDropInMap, rewriteMistakenHandsAsset, rewriteWinstonWording } from './public-page';

const KEY = 'bcs-react-cms-v1';
const empty = (): CmsState => ({ version: 1, draftPages: {}, publishedPages: {}, history: [], audit: [] });

export function loadCmsState(): CmsState {
  if (typeof window === 'undefined') return empty();
  try {
    // Purge legacy Christmas URLs from stale snapshots before they can
    // override the prerender/server copy during hydration.
    const parsed = JSON.parse(rewriteWinstonWording(rewriteBookPrice(rewriteDropInMap(rewriteMistakenHandsAsset(rewriteChristmasAsset(localStorage.getItem(KEY) || 'null')))))) as CmsState | null;
    return parsed?.version === 1 ? { ...empty(), ...parsed } : empty();
  } catch { return empty(); }
}
export function saveCmsState(state: CmsState) { localStorage.setItem(KEY, JSON.stringify(state)); }
export function publishedPage(page: PageContent): PageContent {
  if (typeof window === 'undefined') return page;
  const stored = loadCmsState().publishedPages[page.slug];
  return (stored && normalizePublishedPage(stored, page.slug)) || page;
}
export function publishedNavigation(): NavItem[] {
  if (typeof window === 'undefined') return content.navigation;
  return loadCmsState().navigationPublished || content.navigation;
}
export function publishedLanguages(): LanguageContent[] {
  if (typeof window === 'undefined') return content.languages;
  return loadCmsState().languagesPublished || content.languages;
}
export function publishedForm(form: FormConfig): FormConfig {
  if (typeof window === 'undefined') return form;
  return loadCmsState().formsPublished?.[form.id] || form;
}
export function snapshot(state: CmsState) {
  const { history: _history, audit: _audit, ...rest } = state;
  return structuredClone(rest);
}
export function audit(state: CmsState, actor: string, action: CmsState['audit'][number]['action'], target: string, detail: string) {
  state.audit.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), actor, action, target, detail });
  state.audit = state.audit.slice(0, 100);
}
export const cmsStorageKey = KEY;
