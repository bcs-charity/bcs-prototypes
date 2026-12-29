import json,glob,os,re,html,shutil,time
ROOT=os.environ.get('BCS_REPO_ROOT') or os.path.expanduser('~/workspace/bcs-mockup-whole'); OUT=os.path.join(ROOT,'mockup-prototype')
meta=json.load(open(os.path.join(ROOT,'react/src/content/meta.json'))); nav=meta['navigation']; site=meta['site']
pages=[]
for f in sorted(glob.glob(os.path.join(ROOT,'react/src/content/page-data/*.json'))):
 d=json.load(open(f)); pages.append(d)
files={p['file'] for p in pages}
aliases={'admin.html':'../improved-react/admin.html','bc-44th-conference.html':'conference-2020-2024.html','bereavement-feedback.html':'bereavement-feedback-1.html','bereavement-support.html':'bereavement-support-1.html','children-&-young-people.html':'children-and-young-people.html','children-and-young-people-1.html':'children-and-young-people.html','childrens-visitors.html':'childrens-visitors-1.html','conferences.html':'previous-conferences-1.html','donors.html':'our-donors.html','downloads.html':'resources.html','employees.html':'our-employees-1.html','events.html':'news.html','how-we-can-help-you-1.html':'how-we-can-help-you.html','how-we-can-help.html':'how-we-can-help-you.html','membership-form.html':'membership.html','our-donors-1.html':'our-donors.html','our-employees.html':'our-employees-1.html','please-support-us.html':'you-can-donate-here-1.html','policies,-gdpr-&-api.html':'policies-gdpr-and-api.html','policies.html':'safeguarding-policies.html','previous-conferences.html':'previous-conferences-1.html','previous-events.html':'previous-events-1.html','search-results.html':'search.html','stages-of-grief.html':'the-stages-of-grief-1.html','testimonials.html':'testimonials-1.html','the-stages-of-grief.html':'the-stages-of-grief-1.html','training-registration.html':'training.html#form-training','video-library.html':'video-library-1.html','what-to-expect.html':'what-to-expect-1.html','you-can-donate-here.html':'you-can-donate-here-1.html','bereavement-care-leaflet.pdf':'../improved-react/bereavement-care-leaflet.pdf','about-us.html':'about-us-1.html','about.html':'about-us-1.html','donate.html':'you-can-donate-here-1.html','drop-in-groups.html':'drop-in-support-groups.html','groups.html':'drop-in-support-groups.html','feedback.html':'bereavement-feedback-1.html','volunteer.html':'join-our-team.html','get-help.html':'what-to-expect-1.html','help.html':'how-we-can-help-you.html','contact.html':'contact-us-1.html','contact-us.html':'contact-us-1.html','children.html':'children-and-young-people.html','podcasts.html':'video-library-1.html','podcast.html':'video-library-1.html','home.html':'index.html'}
def rewrite(s):
 if not s: return ''
 s=re.sub(r'<script.*?</script>','',s,flags=re.S|re.I)
 s=s.replace('src="assets/','src="../improved-react/assets/').replace("src='assets/","src='../improved-react/assets/")
 s=s.replace('srcset="assets/','srcset="../improved-react/assets/').replace(', assets/',', ../improved-react/assets/')
 s=s.replace('href="assets/','href="../improved-react/assets/')
 s=s.replace('tel:+442084275720','tel:02084275720').replace('src="christmas-card-robins.jpg"','src="../improved-react/christmas-card-robins.jpg"')
 s=s.replace('href="bereavement-care-leaflet.pdf"','href="../improved-react/bereavement-care-leaflet.pdf"')
 def href(m):
  q,url=m.group(1),m.group(2)
  base=url.split('#')[0].split('?')[0]
  if base=='languages.html': return f'href={q}../improved-react/{url}{q}'
  if base in aliases: url=aliases[base]+url[len(base):]
  return f'href={q}{url}{q}'
 s=re.sub(r'href=(["\'])([^"\']+)\1',href,s)
 return s
def esc(x): return html.escape(str(x or ''),quote=True)
def nav_html(current):
 items=''
 for item in nav:
  label=item['label']; href=aliases.get(item.get('href',''),item.get('href','index.html'))
  if item.get('groups'):
   groups=''
   for g in item['groups']:
    links=''.join(f'<a href="{aliases.get(h,h)}">{esc(l)}</a>' for l,h in g['links'])
    groups+=f'<div class="mega-group"><p class="mega-group-label">{esc(g["label"])}</p>{links}</div>'
   items+=f'<li class="has-mega"><button class="nav-btn" aria-expanded="false">{esc(label)} <span>▾</span></button><div class="mega"><a class="mega-main" href="{href}">{esc(label)} overview →</a><div class="mega-grid">{groups}</div></div></li>'
  else:
   cls='donate-nav' if item.get('emphasis') else ''
   cur=' aria-current="page"' if href==current else ''
   items+=f'<li><a class="{cls}" href="{href}"{cur}>{esc(label)}</a></li>'
 return items.replace('<a href="resources.html">Resources</a>','<a href="resources.html">Resources</a><a href="my-plan.html">My plan</a><a href="practical-checklist.html">Practical checklist</a>',1)
def header(current=''):
 return f'''<a class="skip" href="#main">Skip to main content</a>
<div class="proto-bar">Mockup prototype — not live · Whole-site treatment · Forms go to admin</div>
<header class="header"><div class="utility"><span>Mon, Wed &amp; Thu · 9am–3pm</span><a href="tel:02084275720">☎ 020 8427 5720</a><a href="languages.html">Languages</a><a href="contact-us-1.html">Contact</a></div>
<div class="header-main"><a class="brand" href="index.html" aria-label="Bereavement Care home"><img src="../improved-react/bcs-live-logo.png" alt="Bereavement Care and Support" width="343" height="150"></a>
<div class="mobile-tools"><a href="search.html" aria-label="Search">⌕<span>Search</span></a><a href="tel:02084275720" aria-label="Call">☎<span>Call</span></a><button id="menuBtn" aria-expanded="false" aria-controls="primaryNav">☰<span>Menu</span></button></div>
<nav id="primaryNav" class="primary" aria-label="Primary"><div class="menu-head"><strong>Menu</strong><button id="menuClose">Close ×</button></div><ul><li class="home-item"><a href="index.html"><span aria-hidden="true">🏠</span> Home</a></li>{nav_html(current)}</ul><div class="menu-foot"><a href="tel:02084275720">Call 020 8427 5720</a><a href="languages.html">Languages</a><a href="contact-us-1.html">Contact</a><a class="menu-volunteers" href="volunteers.html">Volunteers login</a></div></nav></div>
<div class="lang-strip" aria-label="Languages"><span class="lang-strip-label">Information in your language</span><details class="lang-selector"><summary><span class="lang-current">Choose language</span> <span class="lang-chevron" aria-hidden="true">▾</span></summary><div class="lang-panel"><p><strong>Our human support is in English and we do not provide translators.</strong> Please ask a bilingual adult you trust to help if needed.</p><div class="lang-options"><a href="?lang=en" hreflang="en" data-language-choice="en"><span lang="en">English</span><small>English</small></a><a href="?lang=ro" hreflang="ro" data-language-choice="ro"><span lang="ro">Română</span><small>Romanian</small></a><a href="?lang=gu" hreflang="gu" data-language-choice="gu"><span lang="gu">ગુજરાતી</span><small>Gujarati</small></a><a href="?lang=pa" hreflang="pa" data-language-choice="pa"><span lang="pa">ਪੰਜਾਬੀ</span><small>Punjabi</small></a><a href="?lang=ta" hreflang="ta" data-language-choice="ta"><span lang="ta">தமிழ்</span><small>Tamil</small></a><a href="?lang=ur" hreflang="ur" data-language-choice="ur"><span lang="ur">اردو</span><small>Urdu</small></a><a href="?lang=pl" hreflang="pl" data-language-choice="pl"><span lang="pl">Polski</span><small>Polish</small></a><a href="?lang=ar" hreflang="ar" data-language-choice="ar"><span lang="ar">العربية</span><small>Arabic</small></a></div></div></details></div></header>'''
def footer():
 return '''<section class="urgent"><div><h2>Need urgent help now?</h2><p>We are not a crisis service. The English wording is authoritative.</p></div><div class="urgent-grid"><a href="tel:999"><strong>999</strong><span>Immediate danger</span></a><a href="tel:116123"><strong>Samaritans 116 123</strong><span>Free, 24 hours</span></a><a href="sms:85258?&body=SHOUT"><strong>Shout 85258</strong><span>Text SHOUT</span></a><a href="tel:08001111"><strong>Childline 0800 1111</strong><span>Children & young people</span></a></div></section>
<footer class="site-footer"><div class="footer-inner"><div class="footer-main"><div class="footer-brand"><a class="footer-brand-link" href="index.html" aria-label="Bereavement Care home"><img class="footer-logo" src="assets/logo-on-green.png" alt="Bereavement Care and Support"></a><div class="footer-brand-text"><p class="footer-supporting">Supporting you through grief and loss.</p><p class="footer-charity">Registered charity no. 1157002</p></div></div><div class="footer-contact"><h3>Contact</h3><address>The Lodge, 64 Pinner Road<br>Harrow HA1 4HZ</address><a class="footer-phone" href="tel:02084275720">020 8427 5720</a><a class="footer-email" href="mailto:admin@bereavementcareandsupport.co.uk">admin@bereavementcareandsupport.co.uk</a><p class="footer-hours"><span>Office hours</span> Mon, Wed &amp; Thu, 9am–3pm</p></div><nav class="footer-explore" aria-label="Footer"><h3>Explore</h3><div class="footer-link-columns"><ul><li><a href="index.html">Home</a></li><li><a href="how-we-can-help-you.html">Get help</a></li><li><a href="children-and-young-people.html">Children &amp; young people</a></li><li><a href="drop-in-support-groups.html">Groups</a></li></ul><ul><li><a href="faqs.html">FAQs</a></li><li><a href="you-can-donate-here-1.html">Support us</a></li><li><a href="https://bit.ly/bereavement-care" target="_blank" rel="noopener noreferrer">Advance personal information<span class="sr-only"> (opens in a new tab)</span></a></li><li><a href="privacy-policy.html">Privacy policy</a></li><li><a href="safeguarding-policies.html">Safeguarding</a></li></ul></div></nav></div><div class="footer-legal"><p>© 2026 Bereavement Care · Free, confidential support in Harrow and Hillingdon, with no time limit.</p><nav aria-label="Footer utility"><a href="volunteers.html">Volunteers login</a><span aria-hidden="true">·</span><a href="../improved-react/admin.html">CMS/Admin (Dave only)</a></nav></div></div></footer>
<nav class="sticky" aria-label="Quick actions"><a href="tel:02084275720">☎ Call</a><a class="sticky-help" href="get-help.html" data-guided-open>Get help</a><a href="you-can-donate-here-1.html">♥ Donate</a></nav>
<script src="assets/app.js?v=20261229-11"></script><script src="assets/showcase.js?v=20261229-11"></script><script src="assets/language-switch.js?v=20261229-11"></script>'''
def shell(title,desc,current,body,extra=''):
 return f'''<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title)} — Mockup prototype</title><meta name="description" content="{esc(desc)}"><meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><meta name="googlebot" content="noindex,nofollow"><link rel="icon" href="assets/favicon.png"><link rel="stylesheet" href="assets/style.css?v=20261229-19"><link rel="stylesheet" href="assets/showcase.css?v=20261229-11"><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#0d4d33"><link rel="apple-touch-icon" href="assets/icon-192.png"><script src="assets/pwa.js?v=20261229-17" defer></script>{extra}</head><body>{header(current)}<main id="main" tabindex="-1">{body}</main>{footer()}</body></html>'''
def form_html(form):
 fields=''
 for f in form['fields']:
  name=f['name']; label=esc(f['label']); req=' required' if f.get('required') else ''; star=' *' if f.get('required') else ''
  if f['type']=='textarea': control=f'<textarea name="{name}" rows="{f.get("rows",4)}" placeholder="{esc(f.get("placeholder",""))}"{req}></textarea>'
  elif f['type']=='select': control='<select name="'+name+'"'+req+'>'+''.join(f'<option value="{esc(o["value"])}">{esc(o["label"])}</option>' for o in f.get('options',[]))+'</select>'
  elif f['type'] in ('radio','checkbox'):
   control='<div class="choices">'+''.join(f'<label class="choice"><input type="{f["type"]}" name="{name}" value="{esc(o["value"])}"{req if f["type"]=="radio" else ""}> <span>{esc(o["value"] if f["type"]=="radio" else o["label"])}</span></label>' for o in f.get('options',[]))+'</div>'
   fields+=f'<fieldset><legend>{label}{star}</legend>{control}</fieldset>'; continue
  else: control=f'<input type="{f["type"]}" name="{name}" autocomplete="{esc(f.get("autocomplete",""))}"{req}>'
  fields+=f'<label class="field"><span>{label}{star}</span>{control}</label>'
 twin={'contact':'contact-us-1.html','referral':'children-and-young-people.html','feedback':'bereavement-feedback-1.html','training':'training.html'}.get(form['id'],'contact-us-1.html')
 langs=' '.join(f'<a href="../improved-react/{twin}?lang={c}" hreflang="{c}">{n}</a>' for c,n in [('ro','Română'),('gu','ગુજરાતી'),('pa','ਪੰਜਾਬੀ'),('ta','தமிழ்'),('ur','اردو'),('pl','Polski'),('ar','العربية')])
 return f'''<section class="form-card" id="form-{form['id']}"><h2>{esc(form.get('googleFormLabel','Send us a message'))}</h2>{rewrite(form.get('introHtml',''))}<p class="boundary">Use this form in another language in the improved twin: {langs}. Translated information is available in our language portal. <strong>Our human support is in English and we do not provide translators.</strong> Please bring your own bilingual adult if that would help.</p><form class="native-form" data-form="{form['id']}">{fields}<label class="field"><span>Language you are using for this form</span><select name="LanguageUsedForForm"><option value="en">English</option><option value="ro">Română</option><option value="gu">ગુજરાતી</option><option value="pa">ਪੰਜਾਬੀ</option><option value="ta">தமிழ்</option><option value="ur">اردو</option><option value="pl">Polski</option><option value="ar">العربية</option></select></label><p class="what-next"><strong>What happens next?</strong> Your answers are sent to the charity admin inbox only when you press submit and see a confirmation reference. For urgent messages call 020 8427 5720.</p><button class="submit" type="submit">{esc(form.get('submitLabel','Submit'))}</button><p class="form-status" role="status" aria-live="polite"></p></form>{rewrite(form.get('closingHtml',''))}</section>'''

def polish(blocks,current):
 # accessible external-link noise: visible arrow, spoken note
 blocks=re.sub(r'<section class="page-hero[^"]*">.*?</section>','',blocks,count=1,flags=re.S|re.I)
 blocks=re.sub(r'<div class="resources-intro">.*?</div>','',blocks,count=1,flags=re.S|re.I)
 blocks=re.sub(r'\(opens in a new tab\)(?=<)','<span aria-hidden="true"> ↗</span><span class="sr-only"> (opens in a new tab)</span>',blocks)
 blocks=blocks.replace('</a><a ','</a> <a ')
 for e in ['🔊','📞','🏠','❤️','♥']:
  blocks=blocks.replace(e,f'<span aria-hidden="true">{e}</span>')
 def tr(m):
  name=m.group(1); return m.group(0)+f' <a class="transcript-link" href="transcripts/{name}.html">Read transcript</a>'
 blocks=re.sub(r'<a[^>]+href="\.\./improved-react/assets/audio/([a-z0-9-]+)\.mp3"[^>]*>.*?</a>',tr,blocks,flags=re.S|re.I)
 # lazy images + dedupe repeated content images on a page (keep first)
 seen=set()
 def img(m):
  tag=m.group(0); src=re.search(r'src="([^"]+)"',tag)
  if src and src.group(1) in seen: return ''
  if src: seen.add(src.group(1))
  if 'loading=' not in tag: tag=tag.replace('<img','<img loading="lazy" decoding="async"',1)
  return tag
 blocks=re.sub(r'<img[^>]*>',img,blocks)
 # contents for long pages
 heads=re.findall(r'<h2[^>]*>(.*?)</h2>',blocks,re.S|re.I)
 clean=[]
 for h in heads:
  t=html.unescape(re.sub('<[^>]+>','',h)).strip()
  if t and t not in clean and len(t)<90: clean.append(t)
 if len(clean)>=5:
  items=''.join(f'<li><a href="#sec-{i+1}">{esc(t)}</a></li>' for i,t in enumerate(clean[:6]))
  n=[0]
  def hid(m):
   n[0]+=1; return f'<h2 id="sec-{n[0]}">{m.group(1)}</h2>' if n[0]<=6 else m.group(0)
  blocks=re.sub(r'<h2(?![^>]*\bid=)[^>]*>(.*?)</h2>',hid,blocks,flags=re.S|re.I)
  blocks=f'<nav class="on-this-page" aria-label="On this page"><strong>On this page</strong><ul>{items}</ul></nav>'+blocks
 return blocks
def hero_actions(current):
 m={
 'you-can-donate-here-1.html':'<a class="btn btn-main" href="#main-content">Ways to give ↓</a><a class="btn outline" href="tel:02084275720">Call 020 8427 5720</a>',
 'contact-us-1.html':'<a class="btn btn-main" href="tel:02084275720">Call 020 8427 5720</a><a class="btn outline" href="#form-contact">Send a message</a>',
 'children-and-young-people.html':'<a class="btn btn-main" href="#form-referral">Make a referral</a><a class="btn outline" href="tel:02084275720">Call 020 8427 5720</a>',
 'drop-in-support-groups.html':'<a class="btn btn-main" href="#main-content">Find a group ↓</a><a class="btn outline" href="tel:02084275720">Talk first</a>',
 'video-library-1.html':'<a class="btn btn-main" href="#main-content">Watch films ↓</a><a class="btn outline" href="resources.html">More resources</a>',
 'resources.html':'<a class="btn btn-main" href="#main-content">Browse resources ↓</a><a class="btn outline" href="search.html">Search</a>',
 }
 if current in m:return m[current]
 if current in ('how-we-can-help-you.html','what-to-expect-1.html','visits-and-referrals.html','bereavement-support-1.html'):
  return '<a class="btn btn-main" href="what-to-expect-1.html">Get help</a><a class="btn outline" href="tel:02084275720">Call 020 8427 5720</a>'
 return '<a class="btn outline" href="contact-us-1.html">Talk to us</a><a class="btn outline" href="tel:02084275720">Call 020 8427 5720</a>'

# homepage
home='''<section class="hero"><div class="hero-copy"><p class="pill" id="officePill">● Office hours Mon, Wed & Thu 9–3</p><h1>You do not have to carry this alone.</h1><p class="lead">Free, confidential bereavement support in Harrow and Hillingdon, with no time limit.</p><div class="hero-actions"><button class="btn btn-main guided-hero-btn" type="button" data-guided-open aria-haspopup="dialog">Find my next step · 3 taps →</button><a class="btn outline" href="contact-us-1.html">Talk to us</a></div><p class="ticks">✓ Free &nbsp; ✓ Confidential &nbsp; ✓ No time limit &nbsp; ✓ Answers stay on this device</p><div data-guided-resume></div></div>
<div class="wave-band"><svg class="wave top" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0,0 L1440,0 L1440,30 C1180,72 980,86 760,52 C520,16 300,6 120,34 C70,42 30,54 0,70 Z"/><path class="wave-line" d="M0,76 C30,60 70,48 120,40 C300,12 520,22 760,58 C980,92 1180,78 1440,36"/></svg><img src="../improved-react/assets/img/original-hands-heart-1200.webp" width="1200" height="799" alt="Golden sunset over the sea, a hand lowering a small heart towards open cupped hands"><svg class="wave bottom" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0,120 L1440,120 L1440,58 C1160,104 900,112 660,76 C430,42 210,30 0,62 Z"/><path class="wave-line" d="M0,56 C210,24 430,36 660,70 C900,106 1160,98 1440,52"/></svg><div class="ready-card"><em>Here when you’re ready.</em><p>One-to-one support, groups and practical guidance — for as long as you need.</p></div></div></section>
<section class="section" id="get-help"><p class="eyebrow">Ways we can help</p><h2>Everything, gently in one place</h2><p class="intro">Not sure where to begin? Use “Find my next step” above for three gentle questions, or browse by who it is for. Fixed rules, no AI chat, no account and no tracking.</p><div class="pathways">
<a class="path-card" href="how-we-can-help-you.html"><img src="../improved-react/assets/img/original-listening-800.webp" alt="A calm listening space"><span><strong>For adults</strong><small>One-to-one support and practical help at your pace.</small><em>Explore support →</em></span></a>
<a class="path-card" href="children-and-young-people.html"><img src="../improved-react/assets/img/children-service-indian-boy-800.webp" alt="A child in a calm support setting"><span><strong>For children and young people</strong><small>Gentle, specialist help to understand and cope with loss.</small><em>Children’s support →</em></span></a>
<a class="path-card" href="drop-in-support-groups.html"><img src="../improved-react/assets/img/possible-group-800.webp" alt="People sitting together in a support group, not touching"><span><strong>Groups near you</strong><small>Friendly peer groups across Harrow and Hillingdon.</small><em>Find a group →</em></span></a></div>
<div class="bento">
<article class="bento-card wide tint-green"><span class="bento-kicker">Groups near you</span><strong>Next drop-in sessions</strong><small>Friendly peer groups across Harrow and Hillingdon, calculated from the published pattern. No appointment needed; please check before travelling on bank holidays and over Christmas.</small><div class="session-grid bento-sessions" data-next-sessions="2" aria-busy="true"><div class="skeleton skeleton-card" aria-hidden="true"></div><div class="skeleton skeleton-card" aria-hidden="true"></div></div><p class="bento-links"><a href="drop-in-support-groups.html#next-sessions">All groups and map →</a></p></article>
<article class="bento-card tint-gold"><span class="bento-kicker">Listen</span><strong>Hear it first</strong><small>Six short recordings with transcripts, from a gentle introduction to getting through Christmas.</small><audio controls preload="none" src="../improved-react/assets/audio/introduction.mp3"></audio><p class="bento-links"><a href="listen.html">Listen library →</a><a href="transcripts/introduction.html">Read transcript</a></p></article>
<article class="bento-card tint-purple"><span class="bento-kicker">My plan &amp; checklist</span><strong>Keep track, gently</strong><small>Save next steps only on this device, tick them off, print or share. Practical tasks are timed so you do not have to do everything today.</small><p class="bento-links"><a href="my-plan.html">My plan →</a><a href="practical-checklist.html">Practical checklist →</a></p></article>
<article class="bento-card wide tint-gold"><span class="bento-kicker">Support us</span><strong>Help us be there, without pressure</strong><small>Donate, join, fundraise while you shop, or volunteer. Support is free whether you give or not.</small><p class="bento-links"><a href="support-us.html">Ways to support us →</a><a href="you-can-donate-here-1.html">Donate</a></p></article>
<article class="bento-card wide"><span class="bento-kicker">Other ways in</span><strong>Start where you are</strong><small>Browse grief pathways by relationship and time, set your own choices without tracking, or contact us in the way that feels safest.</small><p class="bento-links"><a href="pathways.html">Grief pathways →</a><a href="your-choices.html">Your choices</a><a href="contact-us-1.html">Contact us</a></p></article>
</div></section>
<section class="trust"><span>Since 1981</span><span>♥ Free</span><span>Confidential</span><span>∞ No time limit</span><span>Charity no. 1157002</span></section>'''
os.makedirs(os.path.join(OUT,'assets'),exist_ok=True)
open(os.path.join(OUT,'index.html'),'w').write(shell('Bereavement Care | Free Support in Harrow & Hillingdon','Free, confidential bereavement support in Harrow and Hillingdon.','index.html',home))
# inner pages
search=[]
for p in pages:
 if p['file'] in ('index.html','languages.html','search.html'): continue
 blocks=''.join(rewrite(b['html']) for b in p['blocks'])
 # strip duplicate h1 in content, template provides title
 blocks=re.sub(r'<h1[^>]*>.*?</h1>','',blocks,count=1,flags=re.S|re.I)
 blocks=polish(blocks,p['file'])
 forms=''.join(form_html(f) for f in p.get('forms',[]))
 body=f'''<section class="page-hero"><div><p class="breadcrumb"><a href="index.html">Home</a> › {esc(p['h1'])}</p><h1>{esc(p['h1'])}</h1><p>{esc(p.get('description',''))}</p><div class="hero-actions">{hero_actions(p['file'])}</div></div><svg class="page-wave" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0,110 L1440,110 L1440,55 C1100,0 760,105 430,50 C240,20 90,35 0,75 Z"/></svg></section>
<div class="page-layout"><article class="content" id="main-content">{blocks}{forms}</article><aside class="side"><div class="side-card"><h2>Need support?</h2><p>Free and confidential, with no time limit.</p><a class="btn btn-main" href="contact-us-1.html">Talk to us</a><a class="btn outline" href="tel:02084275720">Call 020 8427 5720</a><p class="side-note">Mon, Wed &amp; Thu, 9am–3pm. Leave a message and we will call you back, usually within two working days. The office is open Monday, Wednesday and Thursday, 9am to 3pm.</p></div></aside></div>'''
 open(os.path.join(OUT,p['file']),'w').write(shell(p['title'],p.get('description',''),p['file'],body))
 text=re.sub('<[^>]+>',' ',blocks); text=re.sub(r'\s+',' ',html.unescape(text)).strip()
 search.append({'title':p['h1'],'url':p['file'],'desc':p.get('description',''),'text':text[:2500]})
search.append({'title':'Home','url':'index.html','desc':'Free, confidential bereavement support in Harrow and Hillingdon.','text':'bereavement grief support adults children groups languages listen'})
# search page
body='''<section class="page-hero"><div><p class="breadcrumb"><a href="index.html">Home</a> › Search</p><h1>Search our website</h1><p>Try grief, child, group, training, donate or languages.</p></div><svg class="page-wave" viewBox="0 0 1440 110" preserveAspectRatio="none"><path d="M0,110 L1440,110 L1440,55 C1100,0 760,105 430,50 C240,20 90,35 0,75 Z"/></svg></section><section class="section narrow"><form id="searchForm" role="search"><label class="field"><span>Search</span><input id="searchInput" type="search" autocomplete="off" placeholder="What are you looking for?"></label><button class="btn btn-main" type="submit">Search</button></form><div class="popular"><button>child</button><button>group</button><button>training</button><button>donate</button><button>languages</button></div><div id="searchResults" aria-live="polite"></div></section>'''
open(os.path.join(OUT,'search.html'),'w').write(shell('Search','Search Bereavement Care.','search.html',body))
# languages landing inside prototype linking portal
body='''<section class="page-hero"><div><p class="breadcrumb"><a href="index.html">Home</a> › Languages</p><h1>Information in your language</h1><p>Translated information · <strong>Support is in English</strong> · No translators provided. Please bring your own bilingual adult if that would help.</p></div><svg class="page-wave" viewBox="0 0 1440 110" preserveAspectRatio="none"><path d="M0,110 L1440,110 L1440,55 C1100,0 760,105 430,50 C240,20 90,35 0,75 Z"/></svg></section><section class="section"><div class="lang-grid"><a href="?lang=ro" hreflang="ro" data-language-choice="ro">Română</a><a href="?lang=gu" hreflang="gu" data-language-choice="gu">ગુજરાતી</a><a href="?lang=pa" hreflang="pa" data-language-choice="pa">ਪੰਜਾਬੀ</a><a href="?lang=ta" hreflang="ta" data-language-choice="ta">தமிழ்</a><a href="?lang=ur" hreflang="ur" data-language-choice="ur">اردو</a><a href="?lang=pl" hreflang="pl" data-language-choice="pl">Polski</a><a href="?lang=ar" hreflang="ar" data-language-choice="ar">العربية</a></div></section>'''
open(os.path.join(OUT,'languages.html'),'w').write(shell('Languages','Translated information, support in English.','languages.html',body))
for a,t in aliases.items():
 if a not in files and a.endswith('.html'):
  open(os.path.join(OUT,a),'w').write(f'<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url={t}"><title>Redirect</title><a href="{t}">Continue</a>')
for t in ['introduction','what-to-expect','supporting-children','what-happens-when-you-call','getting-through-christmas','you-dont-have-to-grieve-alone']:
 search.append({'title':t.replace('-',' ').title()+' transcript','url':f'transcripts/{t}.html','desc':'Draft transcript of Listen audio, awaiting approval.','text':'listen audio transcript '+t.replace('-',' ')})
search.append({'title':'Remembered podcasts and films','url':'video-library-1.html','desc':'Podcasts, films and Listen audio.','text':'remembered podcasts listen audio films video'})
search.append({'title':'Languages and translated forms','url':'languages.html','desc':'Translated information; support is in English.','text':'romanian gujarati punjabi tamil urdu polish arabic translated forms'})
open(os.path.join(OUT,'assets/search-index.json'),'w').write(json.dumps(search,ensure_ascii=False))
# Draft transcript pages from Whisper pack if present; preserved as static prototype pages.
tsrc=os.path.expanduser('~/workspace/goals/bereavement-care-website-twin/files/listen-transcripts')
os.makedirs(os.path.join(OUT,'transcripts'),exist_ok=True)
for f in sorted(glob.glob(os.path.join(tsrc,'*.md'))):
 name=os.path.splitext(os.path.basename(f))[0]
 if name=='README': continue
 lines=open(f).read().splitlines(); title=lines[0].lstrip('# ').strip() if lines else name
 paras=[]
 for line in lines[1:]:
  line=line.strip()
  if not line or line.startswith('Audio:'): continue
  paras.append(f'<p>{esc(line)}</p>')
 body=f'<section class="page-hero"><div><p class="breadcrumb"><a href="../index.html">Home</a> › <a href="../video-library-1.html">Listen</a> › Transcript</p><h1>{esc(title)}</h1><p><strong>Draft machine transcript, cleaned and awaiting Dave approval.</strong> Please listen to the audio for the authoritative version.</p><div class="hero-actions"><a class="btn btn-main" href="../improved-react/assets/audio/{name}.mp3">Listen to audio</a><a class="btn outline" href="../video-library-1.html">Podcasts and films</a></div></div></section><div class="page-layout"><article class="content" id="main-content">{"".join(paras)}</article><aside class="side"><div class="side-card"><h2>Need support?</h2><p>Free and confidential, with no time limit.</p><a class="btn btn-main" href="../contact-us-1.html">Talk to us</a><a class="btn outline" href="tel:02084275720">Call 020 8427 5720</a></div></aside></div>'
 page=shell(title,'Transcript of Listen audio.',f'transcripts/{name}.html',body)
 # fix relative asset/nav paths for subdirectory
 page=page.replace('href="assets/','href="../assets/').replace('src="assets/','src="../assets/').replace('href="../improved-react/','href="../../improved-react/').replace('src="../improved-react/','src="../../improved-react/')
 for fn in list(files)+list(aliases):
  if fn.endswith('.html'): page=page.replace(f'href="{fn}"',f'href="../{fn}"')
 open(os.path.join(OUT,'transcripts',name+'.html'),'w').write(page)
print('pages',len([x for x in os.listdir(OUT) if x.endswith('.html')]))
