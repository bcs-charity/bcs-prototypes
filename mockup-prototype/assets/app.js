const nav=document.getElementById('primaryNav'),btn=document.getElementById('menuBtn'),close=document.getElementById('menuClose');
const setMenu=open=>{nav?.classList.toggle('open',open);document.body.classList.toggle('menu-open',open);btn?.setAttribute('aria-expanded',String(open))};btn?.addEventListener('click',()=>{setMenu(true);close?.focus()});
close?.addEventListener('click',()=>{setMenu(false);btn.focus()});
document.querySelectorAll('.has-mega>.nav-btn').forEach(b=>b.addEventListener('click',()=>{const li=b.parentElement,open=li.classList.contains('open');document.querySelectorAll('.has-mega').forEach(x=>{x.classList.remove('open');x.querySelector('.nav-btn')?.setAttribute('aria-expanded','false')});if(!open){li.classList.add('open');b.setAttribute('aria-expanded','true')}}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){setMenu(false);document.querySelectorAll('.has-mega').forEach(x=>x.classList.remove('open'))}});
const pill=document.getElementById('officePill');if(pill){const d=new Date(),open=[1,3,4].includes(d.getDay())&&d.getHours()>=9&&d.getHours()<15;pill.textContent=open?'● Office open today 9–3':'○ Office hours Mon, Wed & Thu 9–3'}
const sf=document.getElementById('searchForm');
async function doSearch(q){const box=document.getElementById('searchResults');if(!box)return;const idx=await fetch('assets/search-index.json?v=20261229-10').then(r=>r.json());const syn={kid:'child',children:'child',bereavement:'grief',death:'grief',died:'grief',group:'groups',counselling:'support',help:'support',language:'languages',podcast:'podcasts',donate:'support',donation:'support','gift aid':'support',crisis:'urgent',samaritans:'urgent',transcript:'listen',audio:'listen',partner:'pathways',anniversary:'pathways',language:'languages',romanian:'languages',urdu:'languages',polish:'languages'};const terms=q.toLowerCase().split(/\s+/).filter(Boolean).flatMap(t=>[t,syn[t]].filter(Boolean));const hits=idx.map(p=>({p,s:terms.reduce((a,t)=>a+(p.title.toLowerCase().includes(t)?5:0)+(p.desc.toLowerCase().includes(t)?3:0)+(p.text.toLowerCase().includes(t)?1:0),0)})).filter(x=>x.s).sort((a,b)=>b.s-a.s).slice(0,12);box.innerHTML=hits.length?hits.map(({p})=>`<article class="result"><h3><a href="${p.url}">${p.title}</a></h3><p>${p.desc||''}</p></article>`).join(''):'<article class="result"><h3>No results found</h3><p>Try child, group, training, podcasts, transcript or languages — or call <a href="tel:02084275720">020 8427 5720</a>.</p></article>'}
sf?.addEventListener('submit',e=>{e.preventDefault();doSearch(document.getElementById('searchInput').value)});
document.querySelectorAll('.popular button').forEach(b=>b.addEventListener('click',()=>{document.getElementById('searchInput').value=b.textContent;doSearch(b.textContent)}));
const q=new URLSearchParams(location.search).get('q');if(q&&sf){document.getElementById('searchInput').value=q;doSearch(q)}
/* Lean npm polish loader (Lucide/Fuse/Leaflet/FullCalendar/Motion lazy bundles). */
(() => { const src=document.currentScript?.src||''; const base=src.replace(/app\.js(?:\?.*)?$/,'');
 const css=document.createElement('link'); css.rel='stylesheet'; css.href=base+'polish.css?v=20261229-10'; document.head.appendChild(css);
 const js=document.createElement('script'); js.src=base+'polish.js?v=20261229-10'; js.defer=true; document.head.appendChild(js); })();

/* ===== Deft modern batch (29 Dec 2026): native popover language panel,
   command-style search dialog with skeleton + grouped results.
   Progressive enhancement only: details selector and search.html remain
   the no-JS / older-browser fallback. Nothing is tracked or sent. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- Language selector: native popover where supported.
     The existing .lang-panel node is moved (not cloned), so the native
     language-switching click handlers on data-language-choice links and
     the boundary wording are preserved exactly. --- */
  const details = document.querySelector('.lang-selector');
  const panel = details?.querySelector('.lang-panel');
  const summary = details?.querySelector('summary');
  if (details && panel && summary && 'popover' in HTMLElement.prototype) {
    const pop = document.createElement('div');
    pop.className = 'lang-popover';
    pop.id = 'bcsLangPopover';
    pop.setAttribute('popover', 'auto');
    pop.setAttribute('aria-label', 'Choose language');
    pop.appendChild(panel);
    document.body.appendChild(pop);
    summary.setAttribute('aria-haspopup', 'true');
    summary.setAttribute('aria-expanded', 'false');
    const place = () => {
      const r = summary.getBoundingClientRect();
      pop.style.position = 'fixed';
      pop.style.margin = '0';
      pop.style.top = (r.bottom + 8) + 'px';
      pop.style.right = Math.max(8, innerWidth - r.right) + 'px';
      pop.style.left = 'auto';
    };
    summary.addEventListener('click', event => {
      event.preventDefault();
      if (pop.matches(':popover-open')) { pop.hidePopover(); return; }
      place();
      pop.showPopover();
    });
    pop.addEventListener('toggle', event => {
      summary.setAttribute('aria-expanded', String(event.newState === 'open'));
      if (event.newState === 'open') place();
    });
    addEventListener('resize', () => { if (pop.matches(':popover-open')) place(); });
    pop.addEventListener('click', event => {
      if (event.target.closest('[data-language-choice]')) pop.hidePopover();
    });
  }

  /* --- Search overlay: Ctrl/Cmd+K or any Search link (except on the
     search page itself). Grouped results, skeleton while the index
     loads, popular searches first. Full search page stays linked. --- */
  if (typeof HTMLDialogElement === 'undefined') return;
  const onSearchPage = /(^|\/)search\.html$/.test(location.pathname);
  const dialog = document.createElement('dialog');
  dialog.className = 'bcs-search';
  dialog.setAttribute('aria-label', 'Search Bereavement Care');
  dialog.innerHTML =
    '<form method="dialog" role="search">' +
    '<input type="search" id="bcsSearchInput" placeholder="Search support, groups, children…" ' +
    'aria-label="Search" autocomplete="off">' +
    '<button class="search-close" value="close" aria-label="Close search">✕</button></form>' +
    '<div class="search-body" id="bcsSearchBody" aria-live="polite"></div>' +
    '<div class="search-foot">Prefer the full page? <a href="search.html">Open search page</a> · ' +
    'Urgent help: <a href="tel:116123">Samaritans 116 123</a></div>';
  document.body.appendChild(dialog);
  const input = dialog.querySelector('#bcsSearchInput');
  const body = dialog.querySelector('#bcsSearchBody');
  const popular = ['Children', 'Groups near me', 'What to expect', 'Listen', 'Donate', 'Languages', 'Training'];
  let indexPromise = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g,
    c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const loadIndex = () => indexPromise ??= fetch('assets/search-index.json?v=' + '20261229-10')
    .then(r => r.json()).catch(() => []);
  const groupOf = url =>
    /group|event|news|conference/.test(url) ? 'Groups, events & news' :
    /resource|listen|transcript|podcast|video|book|leaflet|download/.test(url) ? 'Resources & stories' :
    'Help & support';
  const renderPopular = () => {
    body.innerHTML = '<p class="search-group">Popular searches</p><div class="search-chips">' +
      popular.map(p => `<button type="button">${esc(p)}</button>`).join('') + '</div>';
    body.querySelectorAll('.search-chips button').forEach(b =>
      b.addEventListener('click', () => { input.value = b.textContent; run(b.textContent); }));
  };
  const synonyms = {kid:'child',children:'child',died:'grief',death:'grief',counselling:'support',
    group:'groups',donation:'donate','gift aid':'donate',crisis:'urgent',audio:'listen',
    transcript:'listen',romanian:'languages',urdu:'languages',polish:'languages'};
  async function run(q) {
    q = q.trim();
    if (!q) { renderPopular(); return; }
    body.innerHTML = '<div class="skeleton" aria-hidden="true"></div>'.repeat(3) +
      '<p class="sr-only">Searching…</p>';
    const idx = await loadIndex();
    if (input.value.trim() !== q) return;
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
      .flatMap(t => [t, synonyms[t]].filter(Boolean));
    const hits = idx.map(p => ({p, s: terms.reduce((a, t) => a +
      (p.title.toLowerCase().includes(t) ? 5 : 0) +
      ((p.desc || '').toLowerCase().includes(t) ? 3 : 0) +
      ((p.text || '').toLowerCase().includes(t) ? 1 : 0), 0)}))
      .filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 12);
    if (!hits.length) {
      body.innerHTML = '<p>No results found. Try child, group, training, listen or languages — ' +
        'or call <a href="tel:02084275720">020 8427 5720</a>.</p>';
      return;
    }
    const groups = {};
    hits.forEach(({p}) => (groups[groupOf(p.url)] ??= []).push(p));
    body.innerHTML = Object.entries(groups).map(([name, items]) =>
      `<p class="search-group">${esc(name)}</p>` + items.map(p =>
        `<a class="search-hit" href="${esc(p.url)}"><strong>${esc(p.title)}</strong>` +
        `<small>${esc(p.desc || '')}</small></a>`).join('')).join('');
  }
  let timer;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(input.value), 140); });
  dialog.querySelector('form').addEventListener('submit', event => {
    if (event.submitter?.value === 'close') return;
    event.preventDefault();
    const first = body.querySelector('.search-hit');
    if (first) location.href = first.getAttribute('href');
  });
  const openSearch = () => {
    if (dialog.open) return;
    renderPopular();
    dialog.showModal();
    input.focus();
    loadIndex();
  };
  addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); openSearch();
    }
  });
  if (!onSearchPage) {
    document.querySelectorAll('a[href="search.html"]').forEach(a =>
      a.addEventListener('click', event => { event.preventDefault(); openSearch(); }));
  }
  if (reduced) dialog.style.transition = 'none';
})();
