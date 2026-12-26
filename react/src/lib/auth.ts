export const GOOGLE_CLIENT_ID = '117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com';
export const AUTH_API = 'https://bcs-possible2-api.jlscott-uk.workers.dev';
export const CMS_ALLOWED_EMAILS = new Set([
  'jlscott.uk@gmail.com',
  'davescott121@gmail.com',
  'davescott@bereavementcareandsupport.co.uk',
]);
const TOKEN_KEY = 'bcs_react_cms_google_id';

declare global {
  interface Window {
    google?: { accounts: { id: {
      initialize: (options: { client_id: string; callback: (r: { credential: string }) => void; auto_select?: boolean }) => void;
      renderButton: (el: HTMLElement, options: Record<string, string>) => void;
      disableAutoSelect: () => void;
    } } };
  }
}

function payload(token: string): { email?: string; exp?: number } {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
}
export function storedToken() {
  const token = localStorage.getItem(TOKEN_KEY) || '';
  if (!token || (payload(token).exp || 0) * 1000 < Date.now()) { localStorage.removeItem(TOKEN_KEY); return ''; }
  return token;
}
export async function verifyCmsUser(token: string): Promise<string> {
  const response = await fetch(`${AUTH_API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error('That Google account is not approved for the BCS prototype CMS.');
  const data = await response.json() as { email?: string };
  const email = (data.email || '').toLowerCase();
  if (!CMS_ALLOWED_EMAILS.has(email)) {
    throw new Error('That Google account is not approved for the BCS prototype CMS.');
  }
  localStorage.setItem(TOKEN_KEY, token);
  return email;
}
export function signOut() {
  localStorage.removeItem(TOKEN_KEY);
  window.google?.accounts.id.disableAutoSelect();
}
export async function recordCmsEvent(action: string, collection: string) {
  const token = storedToken();
  if (!token) return;
  // Existing Possible Worker accepts codes only: no content or personal data.
  await fetch(`${AUTH_API}/api/cms/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, collection, role: 'admin' }),
  }).catch(() => undefined);
}
