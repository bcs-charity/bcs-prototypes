/* Improved prototype chrome: mobile menu + dropdowns. Forms/players in functional.js. */
(function () {
  function ready(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }
  ready(function () {
    var burger = document.querySelector('.burger');
    var nav = document.querySelector('nav.primary');
    if (burger && nav) {
      burger.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.textContent = open ? 'Close ✕' : 'Menu ☰'; document.body.classList.toggle('menu-open', open);
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('a') && window.innerWidth <= 1020) {
          nav.classList.remove('open');
          burger.setAttribute('aria-expanded', 'false');
          burger.textContent = 'Menu ☰'; document.body.classList.remove('menu-open');
        }
      });
    }
    document.querySelectorAll('.has-sub > button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var li = btn.parentElement;
        var open = li.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.querySelectorAll('.has-sub').forEach(function (other) {
          if (other !== li) {
            other.classList.remove('open');
            var b = other.querySelector('button');
            if (b) b.setAttribute('aria-expanded', 'false');
          }
        });
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.has-sub')) {
        document.querySelectorAll('.has-sub.open').forEach(function (li) {
          li.classList.remove('open');
          var b = li.querySelector('button');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var openLi = document.querySelector('.has-sub.open');
        document.querySelectorAll('.has-sub.open').forEach(function (li) {
          li.classList.remove('open');
          var b = li.querySelector('button');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (openLi) { var ob = openLi.querySelector('button'); if (ob) ob.focus(); }
        if (nav && nav.classList.contains('open')) {
          nav.classList.remove('open');
          if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.textContent = 'Menu ☰'; document.body.classList.remove('menu-open'); burger.focus(); }
        }
      }
    });
    /* Cookie banner: remember choice locally, prototype only. */
    var cookie = document.querySelector('.cookie');
    if (cookie) {
      try {
        if (localStorage.getItem('bcs-improved-cookie')) cookie.hidden = true;
      } catch (err) {}
      cookie.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          cookie.hidden = true;
          try { localStorage.setItem('bcs-improved-cookie', b.textContent.trim()); } catch (err) {}
        });
      });
    }
  });
})();
/* Round 2: new-tab warnings for external links (audit finding). */
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('a[target="_blank"]').forEach(function (a) {
    if (!a.querySelector('.sr-only')) {
      var s = document.createElement('span');
      s.className = 'sr-only';
      s.textContent = ' (opens in a new tab)';
      a.appendChild(s);
    }
  });
});

/* Round 4: Resources link wall -> cards, preserving every link/description. */
document.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.bc-resources');
  if (!box || box.querySelector('.resource-grid')) return;
  var grid = document.createElement('div'); grid.className = 'resource-grid';
  var paras = Array.prototype.slice.call(box.querySelectorAll(':scope > p')).filter(function(p){ return p.querySelector('a'); });
  paras.forEach(function (p) {
    var nodes = Array.prototype.slice.call(p.childNodes);
    var chunks = [[]];
    nodes.forEach(function(n){ if (n.nodeName === 'BR') chunks.push([]); else chunks[chunks.length-1].push(n); });
    chunks.forEach(function(chunk){
      var tmp = document.createElement('div'); chunk.forEach(function(n){ tmp.appendChild(n.cloneNode(true)); });
      var links = tmp.querySelectorAll('a'); if (!links.length) return;
      var card = document.createElement('article'); card.className='resource-card';
      var first = links[0]; var label = first.textContent.trim();
      var parts = label.split(/\s+[—–-]\s+/);
      var h = document.createElement('h2'); h.textContent = parts[0]; card.appendChild(h);
      var desc = document.createElement('p');
      var rest = parts.slice(1).join(' — ');
      var clone = tmp.cloneNode(true); var cl = clone.querySelector('a'); if (cl) cl.remove();
      var extra = clone.textContent.replace(/\s+/g,' ').trim().replace(/^[-—–]\s*/,'');
      desc.textContent = [rest, extra].filter(Boolean).join(' ');
      if (desc.textContent) card.appendChild(desc);
      links.forEach(function(a){ var na=a.cloneNode(true); na.textContent = links.length>1 ? a.textContent.trim() : 'Visit resource'; card.appendChild(na); });
      grid.appendChild(card);
    });
    p.remove();
  });
  var intro = box.querySelector(':scope > p.sub');
  if (intro) intro.insertAdjacentElement('afterend', grid); else box.appendChild(grid);
});
