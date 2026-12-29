/* Lean npm polish for mockup prototype main pages.
   Lucide icons are inlined from lucide-static; Fuse, Leaflet/FullCalendar and
   Motion mini are separate lazy bundles loaded only where they help. */
(() => {
  'use strict';
  if (window.__bcsPolish) return; window.__bcsPolish = true;
  const script = document.currentScript;
  const base = script ? script.src.replace(/polish\.js(?:\?.*)?$/, '') : 'assets/';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONS = {"phone": "<path d=\"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384\" />", "search": "<path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" />", "menu": "<path d=\"M4 5h16\" /> <path d=\"M4 12h16\" /> <path d=\"M4 19h16\" />", "home": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />", "x": "<path d=\"M18 6 6 18\" /> <path d=\"m6 6 12 12\" />", "chevron-down": "<path d=\"m6 9 6 6 6-6\" />", "heart": "<path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />", "calendar-days": "<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M8 13h.01\" /> <path d=\"M12 13h.01\" /> <path d=\"M16 13h.01\" /> <path d=\"M8 17h.01\" /> <path d=\"M12 17h.01\" /> <path d=\"M16 17h.01\" />", "map-pin": "<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" /> <circle cx=\"12\" cy=\"10\" r=\"3\" />", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M12 6v6l4 2\" />", "arrow-right": "<path d=\"M5 12h14\" /> <path d=\"m12 5 7 7-7 7\" />", "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />", "languages": "<path d=\"m5 8 6 6\" /> <path d=\"m4 14 6-6 2-3\" /> <path d=\"M2 5h12\" /> <path d=\"M7 2h1\" /> <path d=\"m22 22-5-10-5 10\" /> <path d=\"M14 18h6\" />", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />", "life-buoy": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m4.93 4.93 4.24 4.24\" /> <path d=\"m14.83 9.17 4.24-4.24\" /> <path d=\"m14.83 14.83 4.24 4.24\" /> <path d=\"m9.17 14.83-4.24 4.24\" /> <circle cx=\"12\" cy=\"12\" r=\"4\" />"};
  const icon = (name, cls = '') => `<svg class="lucide-icon ${cls}" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  const loadScript = src => new Promise((resolve, reject) => {
    const s = document.createElement('script'); s.src = base + src; s.defer = true;
    s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
  });
  const loadCss = href => { if (!$(`link[href$="${href}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + href; document.head.appendChild(l); } };

  /* Lucide icons replacing emoji/glyphs in chrome, preserving labels. */
  const replaceGlyph = (el, name) => { if (el && !el.querySelector('.lucide-icon')) el.insertAdjacentHTML('afterbegin', icon(name)); };
  $$('.utility a[href^="tel:"]').forEach(a => { a.innerHTML = a.innerHTML.replace('☎', ''); replaceGlyph(a, 'phone'); });
  $$('.mobile-tools a, .mobile-tools button').forEach(el => {
    const label = (el.getAttribute('aria-label') || el.textContent || '').toLowerCase();
    el.innerHTML = el.innerHTML.replace(/[⌕☎☰]/g, '');
    replaceGlyph(el, label.includes('search') ? 'search' : label.includes('call') ? 'phone' : 'menu');
  });
  $$('.home-item a, footer a[href="index.html"]').forEach(a => { a.innerHTML = a.innerHTML.replace(/<span aria-hidden="true">🏠<\/span>/, ''); replaceGlyph(a, 'home'); });
  $$('a[href="search.html"]').forEach(a => { if (a.textContent.includes('🔎')) { a.innerHTML = a.innerHTML.replace('🔎', ''); replaceGlyph(a, 'search'); } });
  $$('footer a[href^="tel:"]').forEach(a => { a.innerHTML = a.innerHTML.replace(/<span aria-hidden="true">📞<\/span>/, ''); replaceGlyph(a, 'phone'); });
  $$('.nav-btn').forEach(b => { b.setAttribute('aria-haspopup', 'true'); const s = $('span', b); if (s) s.innerHTML = icon('chevron-down', 'nav-chevron'); });
  const closeBtn = $('#menuClose'); if (closeBtn) closeBtn.innerHTML = `Close ${icon('x')}`;
  $$('.donate-nav').forEach(a => replaceGlyph(a, 'heart'));
  $$('.lang-strip').forEach(el => { const first = $('span', el); if (first) replaceGlyph(first, 'languages'); });

  /* Accessible menu patterns: Escape returns focus, arrows move in mega menus,
     mobile menu traps Tab while open and restores focus on close. */
  const nav = $('#primaryNav'), menuBtn = $('#menuBtn');
  let lastFocus = null;
  menuBtn?.addEventListener('click', () => { lastFocus = menuBtn; });
  closeBtn?.addEventListener('click', () => { (lastFocus || menuBtn)?.focus(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const openBtn = $('.has-mega.open .nav-btn');
      $$('.has-mega.open').forEach(li => { li.classList.remove('open'); $('.nav-btn', li)?.setAttribute('aria-expanded', 'false'); });
      if (openBtn) openBtn.focus();
      if (nav?.classList.contains('open')) { nav.classList.remove('open'); menuBtn?.setAttribute('aria-expanded', 'false'); menuBtn?.focus(); }
    }
    if (e.key === 'Tab' && nav?.classList.contains('open') && innerWidth <= 900) {
      const focusable = $$('a[href],button:not([disabled])', nav).filter(el => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    const mega = e.target.closest?.('.mega');
    if (mega && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      const links = $$('a[href]', mega); const i = links.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[next].focus();
    }
  }, true);
  $$('.has-mega > .nav-btn').forEach(btn => btn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!btn.parentElement.classList.contains('open')) btn.click(); $('.mega a', btn.parentElement)?.focus(); }
  }));

  /* Urgent-help native dialog: one calm place, keyboard/backdrop friendly. */
  const utility = $('.utility');
  if (utility && !$('#urgentDialog')) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'urgent-open'; btn.innerHTML = `${icon('life-buoy')} Urgent help`;
    btn.setAttribute('aria-haspopup', 'dialog');
    utility.appendChild(btn);
    const dialog = document.createElement('dialog');
    dialog.id = 'urgentDialog'; dialog.className = 'urgent-dialog';
    dialog.setAttribute('aria-labelledby', 'urgentDialogTitle');
    dialog.innerHTML = `<form method="dialog"><button class="dialog-close" aria-label="Close urgent help">${icon('x')}</button></form>
      <h2 id="urgentDialogTitle">Need urgent help now?</h2>
      <p>We are not a crisis service. If someone is in immediate danger, call <a href="tel:999"><strong>999</strong></a>.</p>
      <div class="urgent-dialog-grid">
        <a href="tel:116123"><strong>Samaritans 116 123</strong><span>Free, 24 hours</span></a>
        <a href="tel:08001111"><strong>Childline 0800 1111</strong><span>Children &amp; young people</span></a>
        <a href="sms:85258?&amp;body=SHOUT"><strong>Shout 85258</strong><span>Text SHOUT</span></a>
        <a href="tel:02084275720"><strong>Office 020 8427 5720</strong><span>Mon, Wed &amp; Thu 9am–3pm</span></a>
      </div>`;
    document.body.appendChild(dialog);
    btn.addEventListener('click', () => { lastFocus = btn; dialog.showModal(); $('.dialog-close', dialog)?.focus(); });
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => lastFocus?.focus());
  }

  /* Subtle Motion mini reveal, lazy and never for reduced-motion visitors. */
  if (!reduced && 'IntersectionObserver' in window) {
    const targets = $$('.showcase, .session-card, .result, .content .band, .urgent').slice(0, 40);
    if (targets.length) {
      const start = () => loadScript('polish-motion.js?v=20261229-2').then(() => {
        if (!window.BCSMotion?.animate) return;
        const io = new IntersectionObserver(entries => entries.forEach(entry => {
          if (!entry.isIntersecting) return; io.unobserve(entry.target);
          window.BCSMotion.animate(entry.target, { opacity: [0.001, 1], transform: ['translateY(10px)', 'translateY(0)'] }, { duration: 0.45, easing: 'ease-out' });
        }), { threshold: 0.08 });
        targets.forEach(el => io.observe(el));
      }).catch(() => {});
      if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1800 }); else setTimeout(start, 600);
    }
  }

  /* Fuse.js forgiving search, loaded only on the search page. */
  const searchForm = $('#searchForm');
  if (searchForm) {
    const synonyms = { kid: 'child children', children: 'child', bereavement: 'grief', death: 'grief', died: 'grief', group: 'groups', counselling: 'support', counseling: 'support', help: 'support', podcast: 'podcasts listen', donate: 'support donation gift aid', donation: 'support donate', crisis: 'urgent samaritans', samaritans: 'urgent crisis', transcript: 'listen audio', audio: 'listen transcript', partner: 'pathways', anniversary: 'pathways christmas', romanian: 'languages', urdu: 'languages', polish: 'languages', gujarati: 'languages', punjabi: 'languages', tamil: 'languages', arabic: 'languages' };
    let fusePromise = null;
    const getFuse = () => fusePromise ||= Promise.all([
      loadScript('polish-search.js?v=20261229-2'),
      fetch(base + 'search-index.json').then(r => r.json())
    ]).then(([, idx]) => new window.BCSFuse(idx, {
      keys: [{ name: 'title', weight: 0.5 }, { name: 'desc', weight: 0.3 }, { name: 'text', weight: 0.2 }],
      threshold: 0.42, ignoreLocation: true, minMatchCharLength: 2, includeScore: true
    }));
    const runSearch = async q => {
      const box = $('#searchResults'); if (!box) return;
      const query = (q || '').trim(); if (!query) { box.innerHTML = ''; return; }
      box.innerHTML = '<p class="search-status" role="status">Searching…</p>';
      try {
        const fuse = await getFuse();
        const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
        const merged = new Map();
        terms.forEach(term => {
          [term, ...(synonyms[term] || '').split(/\s+/).filter(Boolean)].forEach(t => {
            fuse.search(t).slice(0, 20).forEach(hit => {
              const prev = merged.get(hit.item.url);
              const score = (1 - (hit.score ?? 0.5)) + (hit.item.title.toLowerCase().includes(t) ? 0.6 : 0);
              merged.set(hit.item.url, { item: hit.item, score: (prev?.score || 0) + score });
            });
          });
        });
        let hits = [...merged.values()].sort((a, b) => b.score - a.score).slice(0, 12);
        box.innerHTML = hits.length
          ? `<p class="search-status" role="status">${hits.length} result${hits.length === 1 ? '' : 's'} for “${query.replace(/[<>&"]/g, '')}”</p>` + hits.map(({ item: p }) => `<article class="result"><h3><a href="${p.url}">${p.title}</a></h3><p>${p.desc || ''}</p></article>`).join('')
          : '<article class="result"><h3>No results found</h3><p>Try child, group, training, podcasts, transcript or languages — or call <a href="tel:02084275720">020 8427 5720</a>.</p></article>';
      } catch (e) { box.innerHTML = '<article class="result"><h3>Search is unavailable just now</h3><p>Please call <a href="tel:02084275720">020 8427 5720</a>.</p></article>'; }
    };
    searchForm.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); runSearch($('#searchInput')?.value); }, true);
    $$('.popular button').forEach(b => b.addEventListener('click', e => { e.stopImmediatePropagation(); $('#searchInput').value = b.textContent; runSearch(b.textContent); }, true));
    const q = new URLSearchParams(location.search).get('q');
    if (q) { $('#searchInput').value = q; runSearch(q); }
  }

  /* Leaflet schematic venue map + FullCalendar, lazy on groups/events only.
     No map tiles or third-party SaaS: Leaflet CRS.Simple draws a warm local
     schematic, so no visitor location/IP is sent to a tile provider. */
  const isGroups = /drop-in-support-groups\.html$/.test(location.pathname);
  const isEvents = /news\.html$/.test(location.pathname);
  if (isGroups || isEvents) {
    const venues = [
      { name: 'Mill Hill', label: 'Hartley Hall, Flower Lane NW7 2JA', x: 80, y: 84 },
      { name: 'Northwood', label: 'Holy Trinity Church Hall HA6 2RP', x: 22, y: 78 },
      { name: 'Hillingdon', label: 'Hillingdon Park Baptist Church UB10 9LS', x: 30, y: 42 },
      { name: 'Ickenham', label: 'St Giles Church Hall UB10 8LE', x: 40, y: 58 },
      { name: 'Uxbridge', label: "St Margaret's Church UB8 1AB", x: 14, y: 30 },
      { name: 'Wealdstone', label: 'Holy Trinity Church HA3 5QX', x: 60, y: 66 }
    ];
    const groupRules = [
      { name: 'Uxbridge Footprints', venue: "St Margaret's Church, Windsor Street, Uxbridge UB8 1AB", rule: 'weekly', day: 1, start: '10:30', end: '11:30' },
      { name: 'Hillingdon', venue: 'Hillingdon Park Baptist Church, 25 Hercies Road UB10 9LS', rule: 'nth', nth: 1, day: 1, start: '10:00', end: '11:30' },
      { name: 'Mill Hill', venue: 'Hartley Hall, Flower Lane NW7 2JA', rule: 'nth', nth: 2, day: 1, start: '18:30', end: '20:00' },
      { name: 'Ickenham', venue: 'St Giles Church Hall UB10 8LE', rule: 'nth', nth: 3, day: 1, start: '14:00', end: '15:30' },
      { name: 'Northwood', venue: 'Holy Trinity Church Hall HA6 2RP', rule: 'nth', nth: 3, day: 2, start: '10:00', end: '12:00' },
      { name: 'Wealdstone', venue: 'Holy Trinity Church HA3 5QX', rule: 'weekly', day: 4, start: '10:30', end: '12:00' },
      { name: 'Mill Hill', venue: 'Hartley Hall, Flower Lane NW7 2JA', rule: 'last', day: 5, start: '13:30', end: '15:00' },
      { name: "Mill Hill Men's Group", venue: 'Hartley Hall, Flower Lane NW7 2JA', rule: 'last', day: 5, start: '15:30', end: '17:00' }
    ];
    const at = (date, time) => { const [h, m] = time.split(':').map(Number); const d = new Date(date); d.setHours(h, m, 0, 0); return d; };
    const groupEvents = () => {
      const events = [], now = new Date();
      for (let offset = 0; offset < 70 && events.length < 28; offset++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
        groupRules.forEach(g => {
          if (d.getDay() !== g.day) return;
          const nth = Math.ceil(d.getDate() / 7);
          const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() < 7;
          if (g.rule === 'nth' && nth !== g.nth) return;
          if (g.rule === 'last' && !last) return;
          if (at(d, g.end) <= now) return;
          events.push({ title: g.name, start: at(d, g.start), end: at(d, g.end), extendedProps: { venue: g.venue } });
        });
      }
      return events.sort((a, b) => a.start - b.start).slice(0, 24);
    };
    const pageEvents = () => $$('.bccard[data-end]').map(card => {
      const time = $('time[datetime]', card), title = $('h3', card)?.textContent?.trim();
      if (!time || !title) return null;
      return { title, start: time.getAttribute('datetime'), allDay: true, url: $('a[href]', card)?.getAttribute('href') };
    }).filter(Boolean);

    const anchor = isGroups ? $('.map-panel') : $('#sec-1')?.closest('.band');
    if (anchor) {
      const section = document.createElement('section');
      section.className = 'band polish-calendar'; section.setAttribute('aria-label', isGroups ? 'Group venues map and calendar' : 'Events calendar');
      section.innerHTML = isGroups
        ? `<h3>${icon('map-pin')} Venues and upcoming sessions</h3><p class="polish-note">A simple schematic map, not to scale. Use Directions on a session card for a route from where you are.</p><div id="venueMap" class="venue-map" role="img" aria-label="Schematic map showing Mill Hill, Northwood, Hillingdon, Ickenham, Uxbridge and Wealdstone group venues"></div><div id="groupCalendar" class="group-calendar"></div>`
        : `<h3>${icon('calendar-days')} Events calendar</h3><p class="polish-note">The same future events, in calendar form.</p><div id="groupCalendar" class="group-calendar"></div>`;
      anchor.after(section);
      const init = () => { loadCss('polish-groups.css?v=20261229-2'); return loadScript('polish-groups.js?v=20261229-2').then(() => {
        const { L, Calendar, dayGridPlugin, listPlugin } = window.BCSGroupsLib || {};
        if (!Calendar) return;
        if (isGroups && L && $('#venueMap')) {
          const map = L.map('venueMap', { crs: L.CRS.Simple, minZoom: 0, maxZoom: 4, zoomControl: true, attributionControl: false, scrollWheelZoom: false, zoomSnap: 0.25 });
          const bounds = [[18, 4], [94, 92]];
          L.rectangle(bounds, { color: '#e7d9bc', weight: 1, fillColor: '#fff7e3', fillOpacity: 1 }).addTo(map);
          L.polyline([[8, 18], [28, 34], [48, 48], [68, 66], [88, 82]], { color: '#b7d3c2', weight: 10, opacity: .55, lineCap: 'round' }).addTo(map);
          venues.forEach(v => {
            const marker = L.circleMarker([v.y, v.x], { radius: 9, color: '#0d4d33', weight: 2, fillColor: '#f2c14e', fillOpacity: 1 }).addTo(map);
            marker.bindPopup(`<strong>${v.name}</strong><br>${v.label}<br><a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(v.label)}">Directions</a>`);
            L.tooltip({ permanent: true, direction: 'top', offset: [0, -10], className: 'venue-label' }).setLatLng([v.y, v.x]).setContent(v.name).addTo(map);
          });
          const size=map.getSize(); map.setView([56,48], Math.log2(Math.min(size.x/92,size.y/80)));
        }
        const calEl = $('#groupCalendar');
        if (calEl) window.__bcsCal = new Calendar(calEl, {
          plugins: [dayGridPlugin, listPlugin], initialView: innerWidth <= 700 ? 'listMonth' : 'dayGridMonth',
          headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,listMonth' },
          buttonText: { today: 'Today', month: 'Month', list: 'List' }, height: 'auto', firstDay: 1,
          events: isGroups ? groupEvents() : pageEvents(), initialDate: isGroups ? undefined : (pageEvents()[0]?.start || undefined),
          eventDidMount: info => { if (info.event.extendedProps.venue) info.el.title = info.event.extendedProps.venue; }
        }).render(); setTimeout(() => window.__bcsCal?.updateSize(), 60);
      }).catch(() => { section.insertAdjacentHTML('beforeend', '<p class="polish-note">Calendar and map could not load; session cards above still have every detail.</p>'); }); };
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { io.disconnect(); init(); } }, { rootMargin: '240px' });
        io.observe(section);
      } else init();
    }
  }
})();
