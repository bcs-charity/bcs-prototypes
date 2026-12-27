import { useEffect, useRef, useState } from 'react';
import { LIVE_LOGO_SRC } from '../lib/live-logo';
import { content } from '../content';
import { publishedLanguages, publishedNavigation } from '../lib/cms-store';

const currentFor = (slug: string) => {
  if (['how-we-can-help-you','what-to-expect-1','visits-and-referrals','childrens-visitors-1'].includes(slug)) return 'Get help';
  if (slug === 'children-and-young-people') return 'Children';
  if (slug === 'drop-in-support-groups') return 'Groups';
  if (slug === 'search') return 'Search';
  if (slug === 'you-can-donate-here-1') return 'Donate';
  return '';
};

export function Header({ slug }: { slug: string }) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [nav, setNav] = useState(content.navigation);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { setNav(publishedNavigation()); }, []);
  useEffect(() => {
    document.body.classList.toggle('menu-open', mobileOpen);
    if (mobileOpen) closeButton.current?.focus();
    return () => document.body.classList.remove('menu-open');
  }, [mobileOpen]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (mobileOpen) { setMobileOpen(false); menuButton.current?.focus(); }
      if (openMenu) {
        setOpenMenu(null);
        document.querySelector<HTMLButtonElement>(`[data-menu-button="${openMenu}"]`)?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (openMenu && !(event.target as Element).closest('.has-menu')) setOpenMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer); };
  }, [mobileOpen, openMenu]);

  return (
    <header className="site-header">
      <div className="utility-bar">
        <div className="shell utility-inner">
          <span className="prototype-note">Improved prototype — not live · Forms checking</span>
          <a href={content.site.phoneHref}>☎ {content.site.phoneDisplay}</a>
          <span className="utility-hours">Mon, Wed &amp; Thu, 9am–3pm</span>
          <span className="utility-spacer" />
          <a href="languages.html">Languages</a>
          <a href="contact-us-1.html">Contact</a>
          <a className="utility-compare" href="https://new.bereavementcareandsupport.co.uk/">Compare twin</a>
          <a className="utility-cms" href="admin.html">CMS</a>
        </div>
      </div>
      <div className="shell header-main">
        <a className="brand" href="index.html" aria-label="Bereavement Care and Support — home">
          <img src={LIVE_LOGO_SRC} alt="Bereavement Care and Support" width="343" height="150" />
        </a>
        <button ref={menuButton} className="menu-button" type="button" aria-expanded={mobileOpen} aria-controls="primary-nav" onClick={() => setMobileOpen(true)}>
          Menu <span aria-hidden="true">☰</span>
        </button>
        <nav id="primary-nav" className={`primary-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Primary">
          <div className="mobile-menu-head">
            <span>Menu</span>
            <button ref={closeButton} type="button" onClick={() => { setMobileOpen(false); menuButton.current?.focus(); }}>Close ×</button>
          </div>
          <ul>
            {nav.map((item) => (
              <li key={item.label} className={item.groups ? 'has-menu' : ''}>
                {item.groups ? (
                  <>
                    <button
                      type="button"
                      data-menu-button={item.label}
                      aria-expanded={openMenu === item.label}
                      aria-haspopup="true"
                      aria-controls={`menu-${item.label.replace(/\s+/g, '-').toLowerCase()}`}
                      onClick={() => setOpenMenu(openMenu === item.label ? null : item.label)}
                    >{item.label} <span className={`menu-chevron ${openMenu === item.label ? 'is-open' : ''}`} aria-hidden="true">▾</span></button>
                    <div id={`menu-${item.label.replace(/\s+/g, '-').toLowerCase()}`} className="mega-menu" hidden={openMenu !== item.label}>
                      {item.groups.map((group) => (
                        <div className="mega-group" key={group.label}>
                          <h2>{group.label}</h2>
                          <ul>{group.links.map(([label, href]) => <li key={href + label}><a href={href} aria-current={href === `${slug}.html` ? 'page' : undefined}>{label}</a></li>)}</ul>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <a className={item.emphasis ? 'donate-link' : ''} href={item.href} aria-current={currentFor(slug) === item.label ? 'page' : undefined}>{item.label}</a>
                )}
              </li>
            ))}
          </ul>
          <div className="mobile-menu-foot">
            <a href={content.site.phoneHref}>Call {content.site.phoneDisplay}</a>
            <a href="languages.html">Languages</a>
            <a href="contact-us-1.html">Contact</a>
          </div>
        </nav>
      </div>
      <div className="mobile-actions">
        <a className="mobile-get-help" href="index.html#get-help-3-taps">Get help</a>
        <a className="mobile-donate" href="you-can-donate-here-1.html">Donate</a>
      </div>
    </header>
  );
}

export function CrisisStrip() {
  return (
    <section className="crisis-strip" aria-labelledby="crisis-title">
      <div>
        <h2 id="crisis-title">Need urgent help now?</h2>
        <p>We are not a crisis service. If you might act on thoughts of harming yourself, please use one of these routes now.</p>
      </div>
      <div className="crisis-actions">
        <a href="tel:999"><strong>999</strong><span>Immediate danger or A&amp;E</span></a>
        <a href="tel:116123"><strong>Samaritans 116 123</strong><span>Free, 24 hours</span></a>
        <a href="sms:85258?&body=SHOUT"><strong>Shout 85258</strong><span>Text SHOUT</span></a>
        <a href="tel:08001111"><strong>Childline 0800 1111</strong><span>For children and young people</span></a>
      </div>
    </section>
  );
}

export function Footer() {
  const [languages, setLanguages] = useState(content.languages);
  useEffect(() => { setLanguages(publishedLanguages()); }, []);
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <a href="index.html" aria-label="Bereavement Care and Support — home"><img className="footer-logo" src={LIVE_LOGO_SRC} alt="" width="343" height="150" loading="lazy" /></a>
          <p>Free, confidential bereavement support in Harrow and Hillingdon, with no time limit.</p>
          <p>{content.site.address}</p>
          <p><a href={content.site.phoneHref}>{content.site.phoneDisplay}</a><br /><a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a></p>
          <p>Office hours: {content.site.hours}.</p>
        </div>
        <nav aria-label="Get support"><h2>Get support</h2><ul>
          <li><a href="how-we-can-help-you.html">How we can help you</a></li>
          <li><a href="children-and-young-people.html">Children &amp; young people</a></li>
          <li><a href="drop-in-support-groups.html">Drop-in support groups</a></li>
          <li><a href="visits-and-referrals.html">Visits &amp; referrals</a></li>
          <li><a href="contact-us-1.html">Contact us</a></li>
          <li><a href="languages.html">Languages</a></li>
        </ul></nav>
        <nav aria-label="About and support us"><h2>About &amp; support us</h2><ul>
          <li><a href="background.html">Background</a></li>
          <li><a href="trustees.html">Trustees</a></li>
          <li><a href="you-can-donate-here-1.html">Donate</a></li>
          <li><a href="join-our-team.html">Join our team</a></li>
          <li><a href="training.html">Training</a></li>
          <li><a href="news.html">News</a></li>
        </ul></nav>
        <div className="footer-urgent">
          <h2>Urgent help</h2>
          <p>We are not a crisis service. If you need urgent help now:</p>
          <ul>
            <li><a href="tel:116123">Samaritans: 116 123</a><span>Free, 24 hours</span></li>
            <li><a href="sms:85258?&body=SHOUT">Shout: text SHOUT to 85258</a></li>
            <li><a href="tel:08001111">Childline: 0800 1111</a></li>
            <li><a href="tel:999">Immediate danger: 999 or A&amp;E</a></li>
          </ul>
          <p className="footer-languages">{languages.map((language) => <a key={language.code} href={`languages.html#${language.code}`} lang={language.code}>{language.nativeName}</a>)}</p>
        </div>
      </div>
      <div className="shell legal-line">
        <span>Registered charity no. {content.site.charityNumber}</span>
        <span>Improved React prototype for review — not the live website</span>
        <a href="https://new.bereavementcareandsupport.co.uk/">Preserved parity twin</a>
        <a href="privacy-policy.html">Privacy</a>
        <a href="safeguarding-policies.html">Safeguarding</a>
      </div>
    </footer>
  );
}

export function CookieNotice() {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setVisible(!localStorage.getItem('bcs-react-cookie-choice')); }, []);
  if (!visible) return null;
  const choose = (choice: string) => { localStorage.setItem('bcs-react-cookie-choice', choice); setVisible(false); };
  return (
    <div className="cookie-notice" role="region" aria-label="Cookie notice">
      <div><h2>Cookies</h2><p>This prototype only remembers your cookie choice and any CMS drafts on this device. Charity Google Forms are connected for checking; signed-out access and notification arrival are not yet confirmed.</p></div>
      <div className="cookie-actions">
        <button type="button" onClick={() => choose('accept')}>Accept</button>
        <button type="button" onClick={() => choose('essential')}>Essential only</button>
      </div>
    </div>
  );
}
