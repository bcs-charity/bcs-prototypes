import { useEffect, useRef, useState } from 'react';
import { LIVE_LOGO_SRC } from '../lib/live-logo';
import { content } from '../content';
import { publishedNavigation } from '../lib/cms-store';

const currentFor = (slug: string) => {
  if (['how-we-can-help-you','what-to-expect-1','visits-and-referrals','childrens-visitors-1'].includes(slug)) return 'Get help for you';
  if (slug === 'children-and-young-people') return 'Children and young people';
  if (slug === 'drop-in-support-groups') return 'Drop-in groups';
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
            <li className="mobile-home-item"><a href="index.html">🏠 Home</a></li>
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
        <a className="mobile-get-help" href="what-to-expect-1.html">Get help</a>
        <a className="mobile-home" href="index.html">🏠 Home</a>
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
  return (
    <footer className="site-footer bc-live-footer">
      <div className="shell">
        <p><strong>Address:</strong> {content.site.address}</p>
        <p><strong>Email:</strong><br /><a href={`mailto:${content.site.email}`}>{content.site.email}</a></p>
        <p><strong>Call us on <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a> 📞</strong></p>
        <p>Bereavement Care is a registered charity (Reg. No. {content.site.charityNumber}) operating in North West London – covering the London Boroughs of Harrow and Hillingdon and the surrounding area.</p>
        <p>© 2026 Bereavement Care</p>
        <nav aria-label="Footer">
          <a href="index.html">HOME</a>
          <a href="https://bit.ly/bereavement-care" target="_blank" rel="noopener noreferrer">ADVANCED PERSONAL INFO</a>
          <a href="https://img1.wsimg.com/blobby/go/923b7eaf-a7c5-4a3a-bb40-48a042601ab8/downloads/4ada3657-f5d6-4522-b9eb-450a8be0c615/BC%20leaflet.pdf?ver=1797157333945" target="_blank" rel="noopener noreferrer">DOWNLOAD OUR LEAFLET</a>
          <a href="privacy-policy.html">PRIVACY POLICY</a>
          <a href="you-can-donate-here-1.html">PLEASE SUPPORT US ❤️</a>
          <a href="faqs.html">FAQS</a>
          <a href="feedback.html">BEREAVEMENT FEEDBACK</a>
          <a href="podcasts.html">'REMEMBERED' PODCASTS</a>
          <a href="safeguarding-policies.html">SAFEGUARDING</a>
        </nav>
        <p className="bc-footer-urgent">Urgent help: <a href="tel:116123">Samaritans 116 123</a> · <a href="sms:85258?&body=SHOUT">Text SHOUT to 85258</a> · <a href="tel:08001111">Childline 0800 1111</a> · <a href="tel:999">999</a></p>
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
      <div><h2>Cookies</h2><p>This prototype only remembers your cookie choice and any CMS drafts on this device. Native forms are in checking mode until the charity endpoint and admin inbox arrival are proved; Google Form fallback links remain.</p></div>
      <div className="cookie-actions">
        <button type="button" onClick={() => choose('accept')}>Accept</button>
        <button type="button" onClick={() => choose('essential')}>Essential only</button>
      </div>
    </div>
  );
}
