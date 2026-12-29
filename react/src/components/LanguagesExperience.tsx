import { useEffect, useRef, useState } from 'react';
import portalCss from '../languages/portal.css?raw';
import portalRuntime from '../languages/portal-runtime.js?raw';
import textSurfacesData from '../languages/text-surfaces-data.js?raw';
import textSurfaces from '../languages/text-surfaces.js?raw';

const CODES = ['en', 'ro', 'gu', 'pa', 'ta', 'ur', 'pl', 'ar'] as const;
type LanguageCode = (typeof CODES)[number];

const codeFromHash = (): LanguageCode => {
  if (typeof window === 'undefined') return 'en';
  const q = new URLSearchParams(window.location.search).get('lang')?.toLowerCase() || '';
  const code = q || window.location.hash.slice(1).toLowerCase();
  return (CODES as readonly string[]).includes(code) ? (code as LanguageCode) : 'en';
};

declare global {
  interface Window {
    __BCS_NATIVE_LANGUAGE_ROOT?: ShadowRoot;
  }
}

/**
 * Native improved-twin language experience.
 *
 * The preserved portal's content, wizards, callback form, text surfaces and
 * audio are mounted inside the React page (shadow DOM keeps its CSS from
 * leaking into the improved-twin chrome). Language pills therefore stay on
 * improved-react/languages.html#<code> instead of linking out to the twin.
 */
export function LanguagesExperience() {
  const [code, setCode] = useState<LanguageCode>(() => codeFromHash());
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => { try { window.localStorage.setItem('bcs-language', code); } catch { /* ignore */ } }, [code]);
  useEffect(() => {
    const onHashChange = () => setCode(codeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${portalCss}</style><div id="app" aria-live="polite"></div>`;
    window.__BCS_NATIVE_LANGUAGE_ROOT = root;
    // Portal runtime is a self-contained script adapted to receive the
    // shadow root; text-surface data/runtime then render into #textSurfaces.
    new Function('root', portalRuntime)(root);
    new Function(textSurfacesData)();
    new Function(textSurfaces)();
    // Language routes open at the top of the page; the hash is a language
    // code, not an in-page anchor, so never scroll the host into view.
    requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0 }));
    return () => {
      if (window.__BCS_NATIVE_LANGUAGE_ROOT === root) delete window.__BCS_NATIVE_LANGUAGE_ROOT;
    };
  }, [code]);

  return (
    <section className="native-languages" aria-label="Information in other languages">{CODES.map((c) => <span key={c} id={c} lang={c} hidden />)}
      <div key={code} ref={hostRef} className="native-languages-host" lang={code} dir={code === 'ur' || code === 'ar' ? 'rtl' : 'ltr'} />
      <noscript>
        <p>Information in other languages needs JavaScript on this prototype. Please call 020 8427 5720.</p>
      </noscript>
    </section>
  );
}
