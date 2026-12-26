import type { FormConfig, LanguageContent, NavItem, PageContent } from '../content/types';
import { storedToken } from './auth';
import { normalizePublishedPage } from './public-page';

/* Server CMS (cms-worker/). Until deployed every call fails fast and the
   site/admin fall back to bundled content + local cache — never blank. */
export const CMS_API = 'https://bcs-improved-cms-api.jlscott-uk.workers.dev';

export interface SiteDoc { navigation: NavItem[]; languages: LanguageContent[]; forms: Record<string, FormConfig>; site: unknown }
export interface ServerState {
  documents: Array<{ kind: 'page' | 'site'; id: string; draft: PageContent | SiteDoc; published: PageContent | SiteDoc; draftRev: number; publishedRev: number; updatedAt: string; updatedBy: string }>;
  media: Array<{ id: string; name: string; src: string; alt: string; focalX: number; focalY: number; crop: string; addedAt: string }>;
  audit: Array<{ at: string; actor: string; action: string; target: string; detail: string }>;
}

async function call(path: string, init: RequestInit = {}, auth = false): Promise<Response> {
  const headers = new Headers(init.headers);
  if (auth) headers.set('Authorization', `Bearer ${storedToken()}`);
  return fetch(`${CMS_API}${path}`, { ...init, headers, signal: AbortSignal.timeout(8000) });
}

export async function fetchPublishedPage(slug: string): Promise<PageContent | null> {
  try {
    // no-store is load-bearing: the public document used to be served with
    // max-age + stale-while-revalidate, so opening the public page straight
    // after publishing rendered the pre-publish copy and a newly added
    // section appeared missing even though the server/history had it.
    const res = await call(`/api/public/page/${slug}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json() as { doc?: PageContent };
    return data.doc ? normalizePublishedPage(data.doc, slug) : null;
  } catch { return null; }
}
export async function fetchServerState(): Promise<ServerState | null> {
  try {
    const res = await call('/api/admin/state', {}, true);
    return res.ok ? await res.json() as ServerState : null;
  } catch { return null; }
}
export async function saveServerDraft(kind: 'page' | 'site', id: string, doc: unknown, baseRev?: number): Promise<{ ok: boolean; draftRev?: number; conflict?: boolean; message?: string }> {
  try {
    const res = await call(`/api/admin/${kind}${kind === 'page' ? `/${id}` : ''}/draft`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ doc, baseRev }),
    }, true);
    const data = await res.json().catch(() => ({})) as { draftRev?: number; message?: string };
    return { ok: res.ok, draftRev: data.draftRev, conflict: res.status === 409, message: data.message };
  } catch { return { ok: false, message: 'CMS server unreachable; draft kept in this browser.' }; }
}
export async function publishServerDoc(kind: 'page' | 'site', id: string, doc: unknown, baseDraftRev?: number): Promise<{ ok: boolean; publishedRev?: number; draftRev?: number; conflict?: boolean; message?: string }> {
  try {
    const res = await call(`/api/admin/${kind}${kind === 'page' ? `/${id}` : ''}/publish`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ doc, baseDraftRev }),
    }, true);
    const data = await res.json().catch(() => ({})) as { publishedRev?: number; draftRev?: number; message?: string };
    return { ok: res.ok, publishedRev: data.publishedRev, draftRev: data.draftRev, conflict: res.status === 409, message: data.message };
  } catch { return { ok: false, message: 'CMS server unreachable; nothing published.' }; }
}
export interface ServerRevision { id: string; rev: number; actor: string; action: string; created_at: string }
export async function fetchServerHistory(kind: 'page' | 'site', id: string): Promise<ServerRevision[] | null> {
  try {
    const res = await call(`/api/admin/${kind}${kind === 'page' ? `/${id}` : ''}/history`, {}, true);
    return res.ok ? (await res.json() as { history: ServerRevision[] }).history : null;
  } catch { return null; }
}
export async function rollbackServerDoc(kind: 'page' | 'site', id: string, rev: number): Promise<{ ok: boolean; publishedRev?: number; draftRev?: number; doc?: PageContent | SiteDoc; draft?: PageContent | SiteDoc; message?: string }> {
  try {
    const res = await call(`/api/admin/${kind}${kind === 'page' ? `/${id}` : ''}/rollback`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rev }),
    }, true);
    const data = await res.json().catch(() => ({})) as { publishedRev?: number; draftRev?: number; doc?: PageContent | SiteDoc; draft?: PageContent | SiteDoc; message?: string };
    return { ok: res.ok, ...data };
  } catch { return { ok: false, message: 'CMS server unreachable; nothing was rolled back.' }; }
}
export async function uploadServerMedia(file: File, alt: string): Promise<{ id: string; src: string; name: string; alt: string } | null> {
  try {
    const res = await call('/api/admin/media', {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name), 'X-Alt': encodeURIComponent(alt || file.name) },
      body: file,
    }, true);
    if (!res.ok) return null;
    return (await res.json() as { media: { id: string; src: string; name: string; alt: string } }).media;
  } catch { return null; }
}
