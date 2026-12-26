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
        burger.textContent = open ? 'Close ✕' : 'Menu ☰';
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('a') && window.innerWidth <= 1020) {
          nav.classList.remove('open');
          burger.setAttribute('aria-expanded', 'false');
          burger.textContent = 'Menu ☰';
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
        document.querySelectorAll('.has-sub.open').forEach(function (li) { li.classList.remove('open'); });
        if (nav && nav.classList.contains('open')) {
          nav.classList.remove('open');
          if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.textContent = 'Menu ☰'; burger.focus(); }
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
