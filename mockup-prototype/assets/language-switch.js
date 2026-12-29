/* Native in-prototype language switching.
   Choosing a language switches this page in place: no redirect to the
   language portal. Translated strings are the existing draft,
   native-unchecked portal/form-shell strings (assets/language-data.js,
   lazy-loaded). Human support is in English; we do not provide
   translators; visitors use their own bilingual adult. Form links keep
   ?lang= so native forms open in the chosen language. */
(() => {
  const NAMES = {en:'English',ro:'Română',gu:'ગુજરાતી',pa:'ਪੰਜਾਬੀ',ta:'தமிழ்',ur:'اردو',pl:'Polski',ar:'العربية'};
  const RTL = new Set(['ur','ar']);
  const scriptSrc = document.currentScript?.src || '';
  const base = scriptSrc.replace(/language-switch\.js(?:\?.*)?$/, '');
  const version = (scriptSrc.match(/\?v=([^&]+)/) || [])[1] || '';
  let dataPromise = null;
  let current = 'en';

  const loadData = () => {
    if (window.BCS_PROTOTYPE_LANG) return Promise.resolve(window.BCS_PROTOTYPE_LANG);
    if (!dataPromise) {
      dataPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = base + 'language-data.js' + (version ? '?v=' + version : '');
        s.onload = () => resolve(window.BCS_PROTOTYPE_LANG);
        s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    return dataPromise;
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Exact-match chrome translation using existing translated strings only.
  // Originals are remembered so switching back to English restores the page.
  const CHROME = {
    'Donate': 'support_us.donate',
    'Talk to us': 'shared.talk_person',
    'Contact': 'shared.contact_office',
    'Languages': 'form.languageLabel',
    'Information in your language': 'form.languageLabel',
    'Free, confidential bereavement support in Harrow and Hillingdon, with no time limit.': 'leaflet.strapline',
    'Children and young people': 'children.title',
    'Drop-in groups': 'dropin.title',
    'Support us': 'support_us.title',
    'Supporting someone who is bereaved': 'supporting_someone.title',
    'Please support us': 'support_us.title',
    'Find out more': 'shared.learn_more',
    'Request a callback': 'shared.callback'
  };
  const originals = new WeakMap(); const tracked = new Set();
  function translateChrome(strings) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || p.closest('.lang-panel, .native-lang-panel, script, style, .pf-form')) return NodeFilter.FILTER_REJECT;
        return CHROME[node.nodeValue.trim()] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      if (!originals.has(node)) originals.set(node, node.nodeValue); tracked.add(node);
      const key = CHROME[originals.get(node).trim()];
      const lead = originals.get(node).match(/^\s*/)[0];
      const trail = originals.get(node).match(/\s*$/)[0];
      node.nodeValue = lead + (strings && strings[key] ? strings[key] : originals.get(node).trim()) + trail;
    });
  }

  function restoreChrome(data) {
    // Restore every node we ever translated, whatever it currently says.
    tracked.forEach(node => { if (node.isConnected) node.nodeValue = originals.get(node); });
    // Reverse-map any foreign chrome string (e.g. nodes recreated by
    // showcase JS, or a page loaded already-translated) back to English.
    if (!data) return;
    const reverse = {};
    Object.entries(CHROME).forEach(([english, key]) => {
      Object.values(data).forEach(strings => { if (strings && strings[key]) reverse[strings[key]] = english; });
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || p.closest('.lang-panel, .native-lang-panel, script, style, .pf-form')) return NodeFilter.FILTER_REJECT;
        return reverse[node.nodeValue.trim()] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const lead = node.nodeValue.match(/^\s*/)[0];
      const trail = node.nodeValue.match(/\s*$/)[0];
      node.nodeValue = lead + reverse[node.nodeValue.trim()] + trail;
    });
  }

  function updateLinks(code) {
    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (!href || /^(https?:|tel:|mailto:|#)/.test(href) || href.startsWith('../')) return;
      const [pathAndQuery, hash] = href.split('#');
      const [path, query] = pathAndQuery.split('?');
      if (!/\.html$/.test(path)) return;
      const params = new URLSearchParams(query || '');
      if (code === 'en') params.delete('lang'); else params.set('lang', code);
      const qs = params.toString();
      a.setAttribute('href', path + (qs ? '?' + qs : '') + (hash ? '#' + hash : ''));
    });
  }

  function panel(strings, code) {
    let el = document.querySelector('.native-lang-panel');
    if (code === 'en' || !strings) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('section');
      el.className = 'native-lang-panel';
      el.setAttribute('aria-live', 'polite');
      const main = document.getElementById('main') || document.querySelector('main');
      const hero = main?.querySelector(':scope > .hero, :scope > .page-hero');
      if (hero) hero.before(el); else if (main) main.prepend(el); else document.body.prepend(el);
    }
    const t = k => esc(strings[k] || '');
    el.lang = code;
    el.dir = RTL.has(code) ? 'rtl' : 'ltr';
    el.innerHTML =
       '<div class="native-lang-head"><span class="native-lang-name">' + esc(NAMES[code]) + '</span>' +
        '<span class="native-lang-draft">' + t('shared.draft') + '</span></div>' +
      '<h2>' + t('leaflet.strapline') + '</h2>' +
      '<p class="native-lang-boundary"><strong>' + t('shared.english_service') + '</strong> ' +
        t('shared.personal_translation') + ' ' + t('shared.child_translator_no') + '</p>' +
      '<p>' + t('leaflet.who_we_help') + ' ' + t('leaflet.what_we_offer') + '</p>' +
      '<div class="native-lang-grid">' +
        '<article><h3>' + t('dropin.title') + '</h3><p>' + t('dropin.intro') + '</p><p>' +
          t('dropin.just_turn_up') + ' ' + t('dropin.bring_translator') + '</p>' +
          '<p><a href="drop-in-support-groups.html?lang=' + code + '">' + t('shared.learn_more') + ' →</a></p></article>' +
        '<article><h3>' + t('children.title') + '</h3><p>' + t('children.intro') + '</p>' +
          '<p><a href="children-and-young-people.html?lang=' + code + '#referral-form">' + t('children.end_refer') + ' →</a></p></article>' +
        '<article><h3>' + t('supporting_someone.title') + '</h3><p>' + t('supporting_someone.intro') + '</p></article>' +
        '<article><h3>' + t('support_us.title') + '</h3><p>' + t('support_us.intro') + '</p>' +
          '<p><a href="please-support-us.html?lang=' + code + '">' + t('support_us.donate') + ' →</a></p></article>' +
      '</div>' +
      '<p>' + t('leaflet.first_contact') + ' ' + t('leaflet.initial_conversation') + '</p>' +
      '<p>' + t('shared.office_hours') + ' <a href="tel:02084275720" dir="ltr">020 8427 5720</a></p>' +
      '<p class="native-lang-actions">' +
        '<a class="btn btn-main" href="contact-us-1.html?lang=' + code + '">' + t('form.formContact') + ' →</a> ' +
        '<a class="btn outline" href="children-and-young-people.html?lang=' + code + '#referral-form">' + t('form.formReferral') + ' →</a> ' +
        '<a class="btn outline" href="?lang=en" data-language-choice="en">English</a></p>' +
      '<p class="native-lang-urgent">' + t('form.urgent') + '</p>';
    el.querySelector('[data-language-choice="en"]')?.addEventListener('click', ev => {
      ev.preventDefault(); apply('en');
    });
  }

  async function apply(code, {push = true} = {}) {
    if (!NAMES[code]) code = 'en';
    current = code;
    try { localStorage.setItem('bcs-language', code); } catch (e) {}
    document.documentElement.lang = code; document.body.dataset.language = code;
    // Prototype layout is LTR; the translated panel itself is RTL for Urdu/Arabic
    // (same approach as the native form shell), so switching cannot break layout.
    document.documentElement.dir = 'ltr';
    document.querySelectorAll('.lang-selector summary').forEach(s => {
      const label = s.querySelector('.lang-current');
      if (label) label.textContent = NAMES[code];
    });
    document.querySelectorAll('[data-language-choice]').forEach(a => {
      const on = a.dataset.languageChoice === code;
      a.setAttribute('aria-current', on ? 'true' : 'false');
      a.classList.toggle('is-current', on);
    });
    document.querySelectorAll('.lang-selector').forEach(d => { d.open = false; });
    if (push) {
      const url = new URL(location.href);
      if (code === 'en') url.searchParams.delete('lang'); else url.searchParams.set('lang', code);
      history.replaceState(null, '', url);
    }
    updateLinks(code);
    // Native forms on this page switch with the selector too.
    document.querySelectorAll('.pf-lang[data-lang="' + code + '"]').forEach(b => {
      if (!b.classList.contains('on')) b.click();
    });
    if (code === 'en') { restoreChrome(null); panel(null, 'en'); loadData().then(d => { if (current === 'en') restoreChrome(d); }).catch(() => {}); return; }
    const data = await loadData().catch(() => null);
    if (current !== code) return;
    const strings = data && data[code];
    translateChrome(strings);
    panel(strings, code);
  }

  document.querySelectorAll('[data-language-choice]').forEach(a => {
    a.addEventListener('click', ev => {
      ev.preventDefault();
      apply(a.dataset.languageChoice);
    });
  });

  // Initial language: ?lang= wins, then the visitor's explicit stored choice.
  const fromUrl = new URLSearchParams(location.search).get('lang');
  let stored = null;
  try { stored = localStorage.getItem('bcs-language'); } catch (e) {}
  const initial = NAMES[fromUrl] ? fromUrl : (NAMES[stored] ? stored : 'en');
  if (initial !== 'en') apply(initial, {push: false});
  else if (fromUrl === 'en') apply('en', {push: false});
})();
