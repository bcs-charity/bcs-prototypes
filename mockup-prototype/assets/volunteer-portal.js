(() => {
'use strict';
/* Real portal frontend: static page holds no portal content. Dummy
   sessions/resources/policies/updates are fetched from the authenticated
   Cloudflare Worker only after server-side Google verification. */
const CLIENT_ID='117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com';
const API='https://bcs-volunteer-portal-api.jlscott-uk.workers.dev';
const ALLOWED=new Set(['jlscott.uk@gmail.com','davescott121@gmail.com','davescott@bereavementcareandsupport.co.uk','jonscott@bereavementcareandsupport.co.uk']);
const TOKEN_KEY='bcs_react_cms_google_id';
const $=s=>document.querySelector(s);
const gate=$('#gate'),portal=$('#portal'),status=$('#gateStatus');
let token='',email='',data=null,activeTag='all';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function payload(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return{}}}
function stored(){const t=localStorage.getItem(TOKEN_KEY)||'';if(!t||(payload(t).exp||0)*1000<Date.now()){localStorage.removeItem(TOKEN_KEY);return''}return t}
async function api(path,opts={}){
  const r=await fetch(API+path,{...opts,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(opts.headers||{})}});
  if(!r.ok)throw new Error('api '+r.status);
  return r.json();
}
async function verify(t){
  token=t;
  const d=await api('/api/me');
  email=String(d.email||'').toLowerCase();
  if(!ALLOWED.has(email))throw new Error('not approved');
  localStorage.setItem(TOKEN_KEY,t);return email;
}
/* QR poster generator — authenticated dummy prototype.
   QR codes are generated locally in the browser (qrcode-generator,
   MIT, lazy-loaded after sign-in); no QR service sees the URL.
   Translated lines reuse the existing draft, native-unchecked
   language strings. Generate/print are audit-logged via /api/poster. */
const POSTER_LANGS=[['en','English'],['ro','Română'],['gu','ગુજરાતી'],['pa','ਪੰਜਾਬੀ'],['ta','தமிழ்'],['ur','اردو'],['pl','Polski'],['ar','العربية']];
const POSTER_GROUPS=[
 ['','No specific group'],
 ['uxbridge','Uxbridge Footprints — Every Monday 10.30–11.30am',"St Margaret's Church, Windsor Street, Uxbridge UB8 1AB"],
 ['hillingdon','Hillingdon — First Monday 10–11.30am','Dovetail Bereavement Support, Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon UB10 9LS'],
 ['mill-hill-mon','Mill Hill — Second Monday 6.30–8pm','Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA'],
 ['ickenham','Ickenham — Third Monday 2–3.30pm','St Giles Church Hall, 1 High Road, Ickenham UB10 8LE'],
 ['northwood','Northwood — Third Tuesday 10am–12 noon','Holy Trinity Church Hall, Gateway Close, off Rickmansworth Road, Northwood HA6 2RP'],
 ['wealdstone','Wealdstone — Every Thursday 10.30am–12 noon','Holy Trinity Church, High Street, Wealdstone HA3 5QX'],
 ['mill-hill-fri','Mill Hill — Last Friday 1.30–3pm','Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA'],
 ['mill-hill-men',"Mill Hill Men's Group — Last Friday 3.30–5pm",'Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA']];
const POSTER_DESTS=[['home','Home / find my next step','index.html'],['groups','Drop-in groups','drop-in-support-groups.html'],['children','Children & young people','children-and-young-people.html'],['contact','Contact form','contact-us-1.html'],['languages','Information in your language','languages.html']];
let posterBuilt=false,posterLibsPromise=null;
function loadPosterLibs(){
  if(posterLibsPromise)return posterLibsPromise;
  const load=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s)});
  posterLibsPromise=Promise.all([load('assets/qrcode-generator.js?v=20261229-13'),load('assets/language-data.js?v=20261229-13')]);
  return posterLibsPromise;
}
function posterState(){
  const f=$('#posterForm');if(!f)return null;
  const d=new FormData(f);
  const group=POSTER_GROUPS.find(g=>g[0]===d.get('group'))||POSTER_GROUPS[0];
  const dest=POSTER_DESTS.find(x=>x[0]===d.get('destination'))||POSTER_DESTS[0];
  const venue=String(d.get('venue')||'').trim()||String(d.get('venuePreset')||'General noticeboard');
  const lang=String(d.get('language')||'en'),size=String(d.get('size')||'A4');
  const params=new URLSearchParams({lang,poster:venue.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'general'});
  if(group[0])params.set('group',group[0]);
  const url='https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/'+dest[2]+'?'+params;
  return {venue,group,dest,lang,size,url};
}
async function updatePoster(){
  const st=posterState();if(!st)return;
  const sheet=$('#posterSheet');if(!sheet)return;
  sheet.className='poster-sheet size-'+st.size.toLowerCase();
  const strings=(window.BCS_PROTOTYPE_LANG||{})[st.lang]||{};
  const en=(window.BCS_PROTOTYPE_LANG||{}).en||{};
  const t=k=>strings[k]||en[k]||'';
  const rtl=['ur','ar'].includes(st.lang);
  $('#posterStrapline').textContent=t('leaflet.strapline');
  $('#posterStrapline').dir=rtl?'rtl':'ltr';
  $('#posterVenue').textContent=st.group[0]?st.group[1]:st.venue;
  $('#posterVenueDetail').textContent=st.group[0]?st.group[2]+' · Just turn up, no booking needed. Check before travelling on bank holidays.':'Free, confidential support in Harrow and Hillingdon — adults, children and young people.';
  const boundary=$('#posterBoundary');
  boundary.dir=rtl?'rtl':'ltr';
  boundary.innerHTML='<strong>'+esc(t('shared.english_service'))+'</strong> '+esc(t('shared.personal_translation'))+' '+esc(t('shared.child_translator_no'))+(st.lang!=='en'?' <span class="poster-draft">'+esc(t('shared.draft'))+'</span>':'');
  $('#posterLangName').textContent=(POSTER_LANGS.find(l=>l[0]===st.lang)||POSTER_LANGS[0])[1];
  $('#posterUrl').textContent=st.url.replace('https://','');
  $('#posterSizeLabel').textContent=st.size+' · '+st.dest[1];
  const qrBox=$('#posterQr');
  try{
    await loadPosterLibs();
    const qr=qrcode(0,'M');qr.addData(st.url);qr.make();
    qrBox.innerHTML=qr.createSvgTag(6,2,'QR code to '+st.dest[1]+' in '+(POSTER_LANGS.find(l=>l[0]===st.lang)||[])[1],'Scan for Bereavement Care support');
    const svg=qrBox.querySelector('svg');if(svg){svg.removeAttribute('width');svg.removeAttribute('height');svg.setAttribute('role','img')}
  }catch{qrBox.innerHTML='<p class="poster-qr-fallback">QR could not load — use the web address below.</p>'}
}
async function posterAudit(action){
  const st=posterState();const out=$('#posterResult');
  out.textContent=action==='print'?'Logging print…':'Generating…';
  const d=await api('/api/poster',{method:'POST',body:JSON.stringify({action,language:st.lang,size:st.size,destination:st.dest[0],group:st.group[0]?st.group[1]:'',venue:st.venue})});
  out.textContent=d.message;
  return d;
}
function renderPoster(){
  const app=$('#posterApp');if(!app||posterBuilt)return;posterBuilt=true;
  app.innerHTML=`
  <div class="poster-layout">
   <form id="posterForm" class="composer poster-controls">
    <h3>Poster choices</h3>
    <label>Venue preset<select name="venuePreset">${['General noticeboard','GP surgery','Library','School','Faith venue','Funeral director','Community centre'].map(v=>`<option>${v}</option>`).join('')}</select></label>
    <label>Venue name (optional)<input name="venue" maxlength="120" placeholder="e.g. Harrow Library noticeboard"></label>
    <label>Drop-in group<select name="group">${POSTER_GROUPS.map(g=>`<option value="${g[0]}">${esc(g[1])}</option>`).join('')}</select></label>
    <label>Poster language<select name="language">${POSTER_LANGS.map(l=>`<option value="${l[0]}">${l[1]}</option>`).join('')}</select></label>
    <label>QR destination<select name="destination">${POSTER_DESTS.map(d=>`<option value="${d[0]}">${d[1]}</option>`).join('')}</select></label>
    <fieldset class="poster-size"><legend>Print size</legend>
      <label><input type="radio" name="size" value="A4" checked> A4</label>
      <label><input type="radio" name="size" value="A5"> A5</label>
    </fieldset>
    <p class="section-intro">QR is generated on this device. No client or personal details on posters. Group contact numbers are deliberately not printed — the main charity number is.</p>
    <div class="poster-actions">
      <button type="button" class="btn" id="posterGenerate">Generate poster</button>
      <button type="button" class="btn btn-main" id="posterPrint">Print poster</button>
      <button type="button" class="btn outline" id="posterCopy">Copy QR link</button>
    </div>
    <p class="form-result" id="posterResult" role="status" aria-live="polite"></p>
   </form>
   <div class="poster-preview-wrap">
    <p class="feed-meta" id="posterSizeLabel">A4 · Home / find my next step</p>
    <article id="posterSheet" class="poster-sheet size-a4" aria-label="Poster preview">
      <div class="poster-wave poster-wave-top" aria-hidden="true"><svg viewBox="0 0 600 70" preserveAspectRatio="none"><path d="M0 45 C120 5 240 75 360 40 C470 8 540 45 600 25 L600 0 L0 0 Z" fill="#174c3a"/><path d="M0 58 C140 18 260 82 390 48 C490 22 550 52 600 38" fill="none" stroke="#d9a441" stroke-width="5"/></svg></div>
      <header class="poster-head">
        <img class="poster-logo" src="../improved-react/bcs-live-logo.png" alt="Bereavement Care and Support">
        <span class="poster-charity">Registered charity no. 1157002</span>
      </header>
      <h3 class="poster-title">You do not have to<br>carry this alone.</h3>
      <p class="poster-strapline" id="posterStrapline">Free, confidential bereavement support in Harrow and Hillingdon</p>
      <div class="poster-hero"><img src="../improved-react/hands-heart-glass-800.webp" alt="A hand holding a translucent amber heart up to the sunset over the sea, above an open receiving hand">
        <svg class="poster-hero-wave" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 35 C120 0 240 60 360 32 C470 6 540 38 600 20 L600 60 L0 60 Z" fill="#fffaf0"/></svg>
      </div>
      <div class="poster-venue-card"><strong id="posterVenue">General noticeboard</strong><span id="posterVenueDetail"></span></div>
      <div class="poster-qr-row">
        <div class="poster-qr" id="posterQr" aria-live="polite">Loading QR…</div>
        <div class="poster-scan"><strong>Scan for support</strong><span id="posterLangName">English</span><small>English · Română · ગુજરાતી · ਪੰਜਾਬੀ · தமிழ் · اردو · Polski · العربية</small><code id="posterUrl"></code></div>
      </div>
      <p class="poster-boundary" id="posterBoundary"></p>
      <footer class="poster-foot">
        <strong>020 8427 5720</strong><span>Mon, Wed &amp; Thu · 9am–3pm</span>
        <small>The Lodge, 64 Pinner Road, Harrow HA1 4HZ · admin@bereavementcareandsupport.co.uk</small>
        <small>Not a crisis service. Samaritans 116 123, free, 24 hours. · Prototype poster — dummy, Dave to check before real use.</small>
      </footer>
      <div class="poster-wave poster-wave-bottom" aria-hidden="true"><svg viewBox="0 0 600 70" preserveAspectRatio="none"><path d="M0 25 C120 65 240 0 360 32 C470 60 540 25 600 45 L600 70 L0 70 Z" fill="#174c3a"/><path d="M0 14 C140 52 260 0 390 24 C490 46 550 18 600 32" fill="none" stroke="#d9a441" stroke-width="5"/></svg></div>
    </article>
   </div>
  </div>`;
  const form=$('#posterForm');
  form.addEventListener('input',()=>updatePoster());
  form.addEventListener('change',()=>updatePoster());
  $('#posterGenerate').addEventListener('click',async()=>{try{await updatePoster();await posterAudit('generate')}catch{$('#posterResult').textContent='Poster could not be audit-logged. Sign in again and retry.'}});
  $('#posterPrint').addEventListener('click',async()=>{try{await updatePoster();await posterAudit('print');window.print()}catch{$('#posterResult').textContent='Print was not audit-logged, so printing has not started. Sign in again and retry.'}});
  $('#posterCopy').addEventListener('click',async()=>{const st=posterState();try{await navigator.clipboard.writeText(st.url);$('#posterResult').textContent='QR link copied.'}catch{$('#posterResult').textContent=st.url}});
  updatePoster();
}

async function load(){
  const role=$('#roleSelect').value;
  data=await api('/api/portal?role='+encodeURIComponent(role));
  renderAll();
  loadHandbook();
  if(role==='admin')loadAudit();
}
let libsPromise=null;
function loadLibs(){
  if(window.BCSPortalLibs)return Promise.resolve();
  if(libsPromise)return libsPromise;
  libsPromise=new Promise(resolve=>{
    const css=document.createElement('link');css.rel='stylesheet';css.href='assets/portal-libs.css?v=20261229-10';document.head.append(css);
    const sc=document.createElement('script');sc.src='assets/portal-libs.js?v=20261229-10';
    sc.onload=()=>resolve();sc.onerror=()=>resolve();document.body.append(sc);
  });
  return libsPromise;
}
async function open(t){
  await verify(t);
  await loadLibs();
  gate.hidden=true;portal.hidden=false;$('#signedInEmail').textContent=email;
  await load();
}
function closed(msg){portal.hidden=true;gate.hidden=false;status.textContent=msg}
async function tryStored(){const t=stored();if(!t){closed('Sign in with Jon or Dave’s Google account to open the portal.');return}
  try{await open(t)}catch{localStorage.removeItem(TOKEN_KEY);closed('That sign-in could not be verified by the portal service. Please sign in again with Jon or Dave’s Google account.')}}
function initGoogle(){
  if(!window.google?.accounts?.id){setTimeout(initGoogle,250);return}
  google.accounts.id.initialize({client_id:CLIENT_ID,callback:async r=>{status.textContent='Verifying with the portal service…';
    try{await open(r.credential)}catch{closed('That Google account is not approved for this portal, or verification failed. The portal remains closed.')}}});
  google.accounts.id.renderButton($('#googleButton'),{theme:'outline',size:'large',shape:'pill',text:'signin_with',width:'320'});
}
const bridgeBtn=$('#bridgeCheck');
if(bridgeBtn)bridgeBtn.addEventListener('click',async()=>{
  const out=$('#bridgeOutput');bridgeBtn.disabled=true;const old=bridgeBtn.textContent;bridgeBtn.textContent='Checking…';
  out.hidden=false;out.textContent='Checking Workspace bridge…';
  try{
    const r=await fetch(API+'/api/workspace-bridge/health',{headers:{Authorization:'Bearer '+token}});
    let d;try{d=await r.json()}catch{d={ok:false,error:'Non-JSON response',status:r.status}}
    out.textContent=JSON.stringify({status:r.status,...d},null,2);
  }catch(e){out.textContent=JSON.stringify({ok:false,error:'Could not reach portal service'},null,2)}
  bridgeBtn.disabled=false;bridgeBtn.textContent=old;
});
$('#signOut').addEventListener('click',()=>{localStorage.removeItem(TOKEN_KEY);token='';data=null;window.google?.accounts?.id?.disableAutoSelect();closed('Signed out. Sign in with Jon or Dave’s Google account to open the portal.');window.scrollTo({top:0,behavior:'smooth'})});

const roles={
 listener:{title:'Bereavement listener view',text:'Your next supervision, listening resources and escalation route first. Dummy data only — no client names or case notes.',focus:['Next supervision','Listening resources','Safeguarding route']},
 children:{title:'Children’s visitor view',text:'Children and young people aged 5–17, young adults 18–25, school/home visiting preparation and child safeguarding first.',focus:['Children & Grief training','Child safeguarding','School liaison']},
 groups:{title:'Drop-in group volunteer view',text:'Group sessions, welcome role and what to do if someone needs a private chat or urgent signposting.',focus:['Group leaders briefing','Welcome guide','Escalation']},
 office:{title:'Office / admin view',text:'Enquiries, rota interest, forms and updates. Real responses remain Dave/office/safeguarding only.',focus:['Office hours','Availability','Updates']},
 trainer:{title:'Trainer view',text:'Course catalogue, cohort sessions and materials to adapt with Dave’s experience.',focus:['Initial training','Children & Grief','Safeguarding refresher']},
 admin:{title:'Portal admin view',text:'Preview every role, see dummy availability submissions and the audit log. Real roles/permissions are Dave’s to confirm.',focus:['All roles','Audit log','Availability submissions']}
};
const card=(badge,title,text,extra='')=>`<article class="vol-card"><span class="badge">${esc(badge)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>${extra}</article>`;
const fmtDate=s=>{const d=new Date(s);return isNaN(d)?esc(s):d.toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})};
const fileBtn=r=>r.file_key?`<p><button type="button" class="btn outline" data-file="${esc(r.file_key)}">Download document</button></p>`:'';
const linkBtn=r=>r.href?`<p><a href="${esc(r.href)}">Open →</a></p>`:'';


/* Lucide icons (ISC) inlined from lucide-static npm package — no CDN, no third-party data service. */
const ICONS={"video": "<svg class=\"lucide lucide-video\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\" /> <rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\" />", "users": "<svg class=\"lucide lucide-users\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />", "table": "<svg class=\"lucide lucide-table\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M12 3v18\" /> <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M3 15h18\" />", "sparkles": "<svg class=\"lucide lucide-sparkles\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path d=\"M20 2v4\" /> <path d=\"M22 4h-4\" /> <circle cx=\"4\" cy=\"20\" r=\"2\" />", "messages-square": "<svg class=\"lucide lucide-messages-square\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\" /> <path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\" />", "message-circle": "<svg class=\"lucide lucide-message-circle\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\" />", "mail": "<svg class=\"lucide lucide-mail\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\" /> <rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\" />", "layout-dashboard": "<svg class=\"lucide lucide-layout-dashboard\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />", "heart": "<svg class=\"lucide lucide-heart\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />", "hard-drive": "<svg class=\"lucide lucide-hard-drive\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M10 16h.01\" /> <path d=\"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\" /> <path d=\"M21.946 12.013H2.054\" /> <path d=\"M6 16h.01\" />", "folder-open": "<svg class=\"lucide lucide-folder-open\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\" />", "file-text": "<svg class=\"lucide lucide-file-text\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M10 9H8\" /> <path d=\"M16 13H8\" /> <path d=\"M16 17H8\" />", "clipboard-list": "<svg class=\"lucide lucide-clipboard-list\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"M12 11h4\" /> <path d=\"M12 16h4\" /> <path d=\"M8 11h.01\" /> <path d=\"M8 16h.01\" />", "calendar": "<svg class=\"lucide lucide-calendar\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" />", "calendar-days": "<svg class=\"lucide lucide-calendar-days\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M8 13h.01\" /> <path d=\"M12 13h.01\" /> <path d=\"M16 13h.01\" /> <path d=\"M8 17h.01\" /> <path d=\"M12 17h.01\" /> <path d=\"M16 17h.01\" />", "bell": "<svg class=\"lucide lucide-bell\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />"};
const icon=n=>`<svg class="lucide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||ICONS.sparkles}</svg>`;
const initials=n=>String(n||'?').replace(/\(dummy\)/g,'').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const avatar=(name,colour)=>`<span class="avatar" style="--av:${esc(colour||'#0b6b4f')}" aria-hidden="true">${esc(initials(name))}</span>`;
const when=s=>{const d=new Date(s);return isNaN(d)?esc(s):d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
async function community(payload,resultEl){
  if(resultEl)resultEl.textContent='Posting…';
  try{const d=await api('/api/community',{method:'POST',body:JSON.stringify(payload)});
    if(resultEl)resultEl.textContent=d.message||'Posted.';
    await load();return true;
  }catch(e){if(resultEl)resultEl.textContent='That could not be posted. Check the team-space boundary (no contact details or client material) and try again.';return false}
}
function bindComposer(id,build){
  const f=$(id);if(!f||f.dataset.bound)return;f.dataset.bound='1';
  f.addEventListener('submit',async e=>{e.preventDefault();
    const ok=await community(build(new FormData(f)),f.querySelector('.form-result'));
    if(ok)f.reset();});
}

function renderResources(list){
  const comments=data?.comments||[];
  $('#resourceCards').innerHTML=list.length?list.map(r=>{
    const cs=comments.filter(c=>c.resource_id===r.id);
    const extra=linkBtn(r)+fileBtn(r)
      +(cs.length?`<div class="comments"><strong>Team comments</strong>${cs.map(c=>`<p>${avatar(c.author)}<span><b>${esc(c.author)}</b> ${esc(c.body)}</span></p>`).join('')}</div>`:'')
      +`<form class="comment-form" data-resource="${esc(r.id)}"><label class="sr-only" for="comment-${esc(r.id)}">Comment on ${esc(r.title)}</label><input id="comment-${esc(r.id)}" name="body" maxlength="800" placeholder="Add a team comment…" required><button type="submit">Comment</button></form>`;
    return card(String(r.tags).replaceAll(',',' · '),r.title,r.detail,extra)}).join('')
    :'<p>No resources match. Try safeguarding, children or listening.</p>';
  $('#resourceCount').textContent=list.length+' resource'+(list.length===1?'':'s')+' shown.';
  document.querySelectorAll('#tagButtons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tag===activeTag)));
  bindFiles();
  document.querySelectorAll('.comment-form').forEach(f=>f.onsubmit=async e=>{e.preventDefault();
    await community({type:'comment',resource_id:f.dataset.resource,body:new FormData(f).get('body')},null);});
}
async function searchResources(){
  const q=$('#resourceSearch').value.trim();
  try{
    const d=await api('/api/resources?role='+encodeURIComponent($('#roleSelect').value)+'&tag='+encodeURIComponent(activeTag)+'&q='+encodeURIComponent(q));
    renderResources(d.resources);
  }catch{ $('#resourceCount').textContent='Resource search could not reach the portal service. Nothing has been shown from a local copy.'; }
}
function bindFiles(){
  document.querySelectorAll('[data-file]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;const old=b.textContent;b.textContent='Downloading…';
    try{
      const r=await fetch(API+'/api/files/'+encodeURIComponent(b.dataset.file),{headers:{Authorization:'Bearer '+token}});
      if(!r.ok)throw new Error('download');
      const url=URL.createObjectURL(await r.blob());
      const a=document.createElement('a');a.href=url;a.download=b.dataset.file;a.click();
      setTimeout(()=>URL.revokeObjectURL(url),4000);
    }catch{alert('That document could not be downloaded. Please sign in again.')}
    b.disabled=false;b.textContent=old;
  });
}
async function loadAudit(){
  const el=$('#auditCards');if(!el)return;
  try{
    const d=await api('/api/audit');
    el.innerHTML=
      card('Audit log','Recent portal activity',d.audit.length?d.audit.map(a=>`${a.created_at} · ${a.email} · ${a.action} ${a.detail}`).join('\n'):'No activity yet.')+
      card('Dummy availability','Recent submissions',d.availability.length?d.availability.map(a=>`${a.created_at} · ${a.email} · ${a.interest} · ${a.days}`).join('\n'):'No dummy availability submitted yet.');
    el.querySelectorAll('p').forEach(p=>p.style.whiteSpace='pre-line');
  }catch{el.innerHTML=card('Audit log','Unavailable','The audit log could not be loaded from the portal service.')}
}
let handbook=null,handbookScenario=null,handbookStep=0,handbookAnswers=[],handbookPhase='home',handbookNotice={},handbookConfidence=[],handbookConcern='',handbookAssumption='';
async function loadHandbook(){
  const root=$('#handbookRoot');if(!root)return;
  try{
    handbook=await api('/api/handbook?role='+encodeURIComponent($('#roleSelect').value));
    handbookScenario=null;handbookStep=0;handbookAnswers=[];handbookPhase='home';handbookNotice={};handbookConfidence=[];
    renderHandbook();
  }catch{root.innerHTML='<p>The dummy Practice handbook could not be loaded from the portal service. Safeguarding policies remain visible; real concerns use the charity route, not this prototype.</p>'}
}
function handbookList(items){return `<ul>${(items||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}
function sourceNotice(ids){if(!ids?.length)return '';const found=handbook.sourceRegister.filter(x=>ids.includes(x.id));return found.map(x=>`<p class="source-notice"><strong>Source:</strong> <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> · ${esc(x.licence)}. ${esc(x.attribution)}</p>`).join('')}
function renderHandbook(){
  const root=$('#handbookRoot');if(!root||!handbook)return;
  if(handbookScenario){renderScenario();return}
  root.innerHTML=`
    <div class="handbook-cycle" aria-label="Practice cycle">${handbook.learningCycle.map((x,i)=>`<span>${i+1}. ${esc(x)}</span>`).join('')}</div>
    <p class="honest-note"><strong>No AI, no competence claim.</strong> Deterministic authored rehearsal. Completion means practice completed, not safeguarding competence or unsupervised readiness.</p>
    <h3>Role pathways</h3><div class="vol-grid">${handbook.pathways.map(x=>`<article class="vol-card"><span class="badge">${esc(x.role)}</span><h3>${esc(x.title)}</h3><p>${esc(x.focus)}</p></article>`).join('')}</div>
    <h3>Practice a dummy scenario</h3>
    <div class="handbook-filters" role="group" aria-label="Filter practice scenarios">${[['all','All'],['children','Children'],['adults','Adults'],['groups','Groups'],['boundaries','Boundaries'],['wellbeing','Your wellbeing']].map(([id,label])=>`<button type="button" data-handbook-filter="${id}" aria-pressed="${id==='all'}">${label}</button>`).join('')}</div>
    <div class="vol-grid handbook-scenarios">${handbook.scenarios.map(s=>`<article class="vol-card" data-tags="${esc((s.tags||[]).join(' '))}"><span class="badge">${esc(s.theme||'Practice')} · ${s.steps.length} decisions</span><h3>${esc(s.title)}</h3><p>${esc(s.context)}</p><button type="button" class="handbook-start" data-scenario="${esc(s.id)}">Start scenario</button></article>`).join('')}</div>
    <h3>Micro-drills (2–5 minutes)</h3><div class="vol-grid" id="microdrills">${handbook.microdrills.map(d=>`<article class="vol-card microdrill" data-drill="${esc(d.id)}"><span class="badge">Micro-drill</span><h3>${esc(d.title)}</h3><p>${esc(d.prompt)}</p><div class="handbook-choices">${d.choices.map(c=>`<button type="button" data-drill-choice="${esc(c.id)}">${esc(c.text)}</button>`).join('')}</div><p class="handbook-feedback" role="status" hidden></p></article>`).join('')}</div>
    <h3>Phrase lab</h3><div class="vol-grid">${handbook.phraseLab.map(x=>`<article class="vol-card"><h3>${esc(x.title)}</h3><blockquote>${esc(x.model)}</blockquote>${sourceNotice(x.sourceIds)}</article>`).join('')}</div>
    <h3>${esc(handbook.recordLab.title)}</h3><article class="vol-card"><h3>Record fragments</h3>${handbookList(handbook.recordLab.recordFragments)}<h3>SBAR handover</h3>${handbookList(handbook.recordLab.sbar)}<h3>Spot the flaw</h3>${handbookList(handbook.recordLab.flaws)}</article>
    <h3>Handbook chapters</h3>
    <label class="handbook-search">Search handbook <input id="handbookSearch" type="search" placeholder="suicide, child, domestic, language, records…"></label>
    <div id="handbookChapters">${handbook.chapters.map(ch=>`<details class="handbook-chapter" data-search="${esc((ch.title+' '+ch.summary+' '+ch.points.join(' ')).toLowerCase())}"><summary>${esc(ch.title)}</summary><p><strong>${esc(ch.summary)}</strong></p>${ch.licenceNotice?`<p class="source-notice">${esc(ch.licenceNotice)}</p>`:''}${sourceNotice(ch.sourceIds)}${handbookList(ch.points)}${ch.practice?`<p class="handbook-reflection"><strong>Practice prompt:</strong> ${esc(ch.practice)}</p>`:''}<div class="handbook-say"><div><h4>Say</h4>${handbookList(ch.say)}</div><div><h4>Avoid</h4>${handbookList(ch.avoid)}</div></div></details>`).join('')}</div>
    <details class="handbook-chapter"><summary>Open-source register and attribution</summary>${handbook.sourceRegister.map(x=>`<article class="source-register"><h4><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></h4><p><strong>${esc(x.publisher)}</strong> · <a href="${esc(x.licenceUrl)}" target="_blank" rel="noopener">${esc(x.licence)}</a> · accessed ${esc(x.accessed)} · review ${esc(x.reviewDate)}</p><p>${esc(x.allowedUse)}. Exclusions: ${esc(x.exclusions)}.</p><p>${esc(x.attribution)} Share-alike: ${x.shareAlike?'yes':'no'}. Status: ${esc(x.safeguardingStatus)}.</p></article>`).join('')}</details>
    <details class="handbook-chapter"><summary>External learning shelf — link only</summary><ul>${handbook.externalShelf.map(x=>`<li><a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.title)} ↗</a> — ${esc(x.note)}</li>`).join('')}</ul></details>
    <details class="handbook-chapter"><summary>Dave/trustee checks before real use</summary>${handbookList(handbook.daveChecks)}</details>
    <details class="handbook-chapter"><summary>Prior-art sources used</summary><ul>${handbook.sources.map(x=>`<li><a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.title)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></details>`;
  root.querySelectorAll('[data-handbook-filter]').forEach(b=>b.onclick=()=>{root.querySelectorAll('[data-handbook-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));const f=b.dataset.handbookFilter;root.querySelectorAll('.handbook-scenarios .vol-card').forEach(card=>{card.hidden=f!=='all'&&!card.dataset.tags.split(' ').includes(f)})});
  root.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{
    handbookScenario=handbook.scenarios.find(s=>s.id===b.dataset.scenario);
    handbookStep=0;handbookAnswers=[];handbookNotice={};handbookConfidence=[];handbookPhase='prepare';renderScenario();window.scrollTo({top:0});
  });
  root.querySelectorAll('.microdrill').forEach(card=>{
    const drill=handbook.microdrills.find(d=>d.id===card.dataset.drill);
    card.querySelectorAll('[data-drill-choice]').forEach(b=>b.onclick=()=>{
      const picked=drill.choices.find(c=>c.id===b.dataset.drillChoice);const out=card.querySelector('.handbook-feedback');
      out.hidden=false;out.textContent=(picked.level==='best'?'Best practice':picked.level==='caution'?'Caution':'Unsafe')+': '+picked.feedback;
    });
  });
  const search=$('#handbookSearch');
  if(search)search.addEventListener('input',()=>{
    const q=search.value.trim().toLowerCase();
    root.querySelectorAll('.handbook-chapter[data-search]').forEach(d=>{d.hidden=Boolean(q&&!d.dataset.search.includes(q))});
  });
}
function scenarioShell(inner,badge){
  const s=handbookScenario;
  return `<article class="vol-card handbook-run"><span class="badge">${esc(badge)}</span><h3>${esc(s.title)}</h3><p>${esc(s.context)}</p>${inner}<p><button type="button" class="handbook-secondary" id="handbookExit">Back to Practice handbook</button></p></article>`;
}
function bindScenarioExit(){const b=$('#handbookExit');if(b)b.onclick=()=>{handbookScenario=null;handbookPhase='home';renderHandbook()}}
function renderScenario(feedback=''){
  const root=$('#handbookRoot'),s=handbookScenario;if(!root||!s)return;
  if(handbookPhase==='prepare'){
    root.innerHTML=scenarioShell(`<h4>Prepare</h4><p>${esc(s.prepare.warning)}</p><p><strong>Your job:</strong> ${esc(s.prepare.job)}</p><p><strong>Not your job:</strong> ${esc(s.prepare.notJob)}</p><div class="handbook-cycle">${s.prepare.cycle.map((x,i)=>`<span>${i+1}. ${esc(x)}</span>`).join('')}</div><p><button type="button" class="handbook-start" id="handbookNext">Notice cues →</button></p>`,'Dummy scenario · Prepare');
    $('#handbookNext').onclick=()=>{handbookPhase='notice';renderScenario()};bindScenarioExit();return;
  }
  if(handbookPhase==='notice'){
    root.innerHTML=scenarioShell(`<h4>Notice: fact, inference, unknown or protective factor?</h4>${s.notice.map(n=>`<fieldset class="notice-item"><legend>${esc(n.text)}</legend>${[['fact','Fact'],['inference','Inference'],['unknown','Unknown'],['protective','Protective']].map(([v,label])=>`<label><input type="radio" name="${esc(n.id)}" value="${v}" ${handbookNotice[n.id]===v?'checked':''}> ${label}</label>`).join('')}</fieldset>`).join('')}<p class="form-result" id="noticeResult" role="status"></p><p><button type="button" class="handbook-start" id="handbookNext">Make sense →</button></p>`,'Dummy scenario · Notice');
    $('#handbookNext').onclick=()=>{
      handbookNotice={};let missing=false;
      s.notice.forEach(n=>{const v=root.querySelector(`input[name="${n.id}"]:checked`)?.value;if(!v)missing=true;else handbookNotice[n.id]=v});
      if(missing){$('#noticeResult').textContent='Choose a classification for every cue.';return}
      handbookPhase='sense';renderScenario();
    };bindScenarioExit();return;
  }
  if(handbookPhase==='sense'){
    const correct=s.notice.filter(n=>handbookNotice[n.id]===n.kind).length;
    root.innerHTML=scenarioShell(`<h4>Make sense</h4><p>You classified ${correct} of ${s.notice.length} cues as authored. ${esc(s.confidencePrompt)}</p><fieldset class="notice-item"><legend>Concern now</legend>${['low','rising','urgent'].map(v=>`<label><input type="radio" name="concern" value="${v}"> ${v}</label>`).join('')}</fieldset><fieldset class="notice-item"><legend>What assumption might capture you?</legend>${s.debrief.assumptions.map((x,i)=>`<label><input type="radio" name="assumption" value="${i}"> ${esc(x)}</label>`).join('')}</fieldset><p class="form-result" id="senseResult" role="status"></p><p><button type="button" class="handbook-start" id="handbookNext">Stay with the person →</button></p>`,'Dummy scenario · Make sense');
    $('#handbookNext').onclick=()=>{
      handbookConcern=root.querySelector('input[name="concern"]:checked')?.value||'';
      const a=root.querySelector('input[name="assumption"]:checked')?.value;
      if(!handbookConcern||a===undefined){$('#senseResult').textContent='Choose concern and an assumption to examine.';return}
      handbookAssumption=s.debrief.assumptions[Number(a)];handbookPhase='decisions';renderScenario();
    };bindScenarioExit();return;
  }
  if(handbookPhase==='record'){
    root.innerHTML=scenarioShell(`<h4>Record and escalate</h4><p>Choose the strongest record/handover approach.</p><div class="handbook-choices">
      <button type="button" data-record="best">Record date/time/place, exact words, observations separated from opinion, wishes, action, owner, who was told and when; then SBAR handover.</button>
      <button type="button" data-record="caution">Write a long narrative with your conclusion first and no named owner.</button>
      <button type="button" data-record="unsafe">Keep personal phone notes and discuss in team chat.</button></div><p class="handbook-feedback" id="recordFeedback" role="status" hidden></p><p><button type="button" class="handbook-start" id="handbookNext" hidden>Reflect and revisit →</button></p>`,'Dummy scenario · Record and escalate');
    root.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>{
      const out=$('#recordFeedback');out.hidden=false;
      out.textContent=b.dataset.record==='best'?'Best practice: factual record plus SBAR — Situation, Background, Assessment, Recommendation.':b.dataset.record==='caution'?'Caution: opinion-first records hide facts, urgency and ownership.':'Unsafe: no personal-device records or team-space case discussion.';
      $('#handbookNext').hidden=false;
    });
    $('#handbookNext').onclick=()=>{handbookPhase='complete';renderScenarioComplete()};bindScenarioExit();return;
  }
  if(handbookStep>=s.steps.length){handbookPhase='record';renderScenario();return}
  const step=s.steps[handbookStep];
  root.innerHTML=scenarioShell(`
    <progress value="${handbookStep}" max="${s.steps.length}" aria-label="Scenario progress"></progress>
    ${feedback?`<p class="handbook-feedback" role="status">${esc(feedback)}</p>`:''}
    <p class="feed-meta">${esc(step.stage)} · ${esc(step.dimension)}</p><h4>${esc(step.prompt)}</h4>
    <fieldset class="notice-item"><legend>Confidence before choosing</legend>${[['guessing','Guessing'],['fairly','Fairly confident'],['certain','Certain']].map(([v,label])=>`<label><input type="radio" name="confidence" value="${v}"> ${label}</label>`).join('')}</fieldset>
    <div class="handbook-choices">${step.choices.map(c=>`<button type="button" data-choice="${esc(c.id)}">${esc(c.text)}</button>`).join('')}</div>
    <p class="form-result" id="choiceResult" role="status"></p>`,`Dummy scenario · decision ${handbookStep+1} of ${s.steps.length}`);
  root.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
    const conf=root.querySelector('input[name="confidence"]:checked')?.value;
    if(!conf){$('#choiceResult').textContent='Choose confidence first — calibration is part of practice.';return}
    const picked=step.choices.find(c=>c.id===b.dataset.choice);
    handbookAnswers.push(picked.id);handbookConfidence.push(conf);handbookStep++;
    renderScenario(`${picked.level==='best'?'Best practice':picked.level==='caution'?'Caution':'Unsafe'}: ${picked.feedback}`);
  });
  bindScenarioExit();
}
async function renderScenarioComplete(){
  const root=$('#handbookRoot'),s=handbookScenario;if(!root||!s)return;
  const levels=s.steps.map((step,i)=>step.choices.find(c=>c.id===handbookAnswers[i])?.level);
  const best=levels.filter(x=>x==='best').length;
  const noticeBest=s.notice.filter(n=>handbookNotice[n.id]===n.kind).length;
  const over=s.steps.filter((step,i)=>handbookConfidence[i]==='certain'&&levels[i]!=='best').length;
  root.innerHTML=`<article class="vol-card handbook-run"><span class="badge">Reflect and revisit</span>
    <h3>${esc(s.title)}</h3><p><strong>${best} of ${s.steps.length}</strong> decisions matched best practice; <strong>${noticeBest} of ${s.notice.length}</strong> cues classified as authored. ${over?`<strong>${over}</strong> certain-but-not-best decision(s) to examine in supervision.`:'No certain-but-not-best decisions.'} This is rehearsal, not a pass/fail or competence claim.</p>
    <p>${esc(s.takeaway)}</p><p class="handbook-reflection"><strong>Assumption examined:</strong> ${esc(handbookAssumption||'Not selected')}</p>
    <p class="handbook-reflection"><strong>Take to supervision:</strong> ${esc(s.debrief.supervision)}</p><p>${esc(s.debrief.revisit)}</p>
    <p class="form-result" id="handbookCompleteResult">Recording dummy completion…</p>
    <p><button type="button" class="handbook-start" id="handbookAgain">Try again</button> <button type="button" class="handbook-secondary" id="handbookBack">All scenarios & handbook</button></p></article>`;
  $('#handbookAgain').onclick=()=>{handbookStep=0;handbookAnswers=[];handbookNotice={};handbookConfidence=[];handbookPhase='prepare';renderScenario()};
  $('#handbookBack').onclick=()=>{handbookScenario=null;handbookPhase='home';renderHandbook()};
  try{
    const d=await api('/api/handbook/complete',{method:'POST',body:JSON.stringify({scenarioId:s.id,answers:handbookAnswers,confidence:handbookConfidence,notice:handbookNotice})});
    $('#handbookCompleteResult').textContent=d.message;
  }catch{$('#handbookCompleteResult').textContent='Dummy completion could not be recorded; no real case details were sent.'}
}
function renderAll(){
  if(!data)return;
  const role=roles[data.role]||roles.listener;
  $('#roleIntro').innerHTML=`<h2>${esc(role.title)}</h2><p>${esc(role.text)}</p><p><strong>First things:</strong> ${esc(role.focus.join(' · '))}</p><p><span class="badge">Dummy data</span> Served from the authenticated portal service after Google verification. No real personal or client data.</p>`;
  renderPoster();
  $('#homeCards').innerHTML=[
    card('Start here','Your role preview',role.text),
    card('Office','Office hours','Monday, Wednesday and Thursday, 9am–3pm. Call 020 8427 5720; leave a message outside those hours.'),
    card('Always visible','Safeguarding','Policies and escalation route are one tap away in this portal.','<p><a href="#policies">Safeguarding →</a> · <a href="#practice-handbook">Practice handbook practice →</a></p>'),
    card('Next session',data.sessions[0]?.title||'No sessions',data.sessions[0]?fmtDate(data.sessions[0].starts_at)+' · '+data.sessions[0].venue:'Sessions will appear here.')
  ].join('');
  $('#sessionCards').innerHTML=data.sessions.map(s=>card(s.kind+' · '+fmtDate(s.starts_at),s.title,`${s.detail} Venue: ${s.venue}. Lead: ${s.lead}. ${s.places}.`)).join('')||'<p>No sessions for this role yet.</p>';
  $('#courseCards').innerHTML=data.courses.map(c=>card(c.meta,c.title,c.detail)).join('');
  const tags=['all',...new Set(data.resources.flatMap(r=>String(r.tags).split(',')))];
  if(!tags.includes(activeTag))activeTag='all';
  $('#tagButtons').innerHTML=tags.map(t=>`<button type="button" data-tag="${esc(t)}" aria-pressed="${t===activeTag}">${esc(t)}</button>`).join('');
  document.querySelectorAll('#tagButtons button').forEach(b=>b.onclick=()=>{activeTag=b.dataset.tag;searchResources()});
  renderResources(data.resources);
  $('#policyCards').innerHTML=data.policies.map(p=>card(p.version,p.title,p.detail,linkBtn(p)+fileBtn(p))).join('');
  $('#supervisionCards').innerHTML=data.sessions.filter(s=>/supervision|reflective/i.test(s.kind+s.title))
    .map(s=>card(fmtDate(s.starts_at),s.title,s.detail)).join('')
    +card('Reflective practice','Themes and learning only','No identifiable client material belongs in the portal.');
  $('#formCards').innerHTML=[
    card('Dummy form','Expenses claim','Dummy guide in Resources. Real claims need a Dave-confirmed finance route.','<p><a href="#resources">Expenses guide →</a></p>'),
    card('Live dummy form','Availability update','Submissions are saved in the portal database as dummy data and shown in the admin audit view.','<p><a href="#availability">Update availability →</a></p>'),
    card('Public','Training enquiry','Use the public training page/form route for course enquiries.','<p><a href="training.html">Training enquiry →</a></p>'),
    card('Safeguarding','Incident / concern route','Route card in Resources. Urgent risk: 999. No case details in portal forms.','<p><a href="#policies">Safeguarding →</a></p>')
  ].join('');
  $('#updateCards').innerHTML=data.updates.map(u=>card(u.posted_at,u.title,u.detail)).join('');
  $('#contactCards').innerHTML=data.contacts.map(c=>card(c.route,c.title,c.detail)).join('');

  const team=data.team||[],ann=data.announcements||[],threads=data.threads||[],circles=data.circles||[],
    shouts=data.shoutouts||[],polls=data.polls||[],swaps=data.swaps||[],docs=data.docs||[],notes=data.notifications||[];
  $('#heroStats').innerHTML=[[team.length,'team profiles'],[ann.length,'board posts'],[circles.length,'circles'],[swaps.filter(x=>x.status==='open').length,'open swaps'],[polls.length,'live polls']]
    .map(([n,l])=>`<span class="stat"><strong>${n}</strong>${esc(l)}</span>`).join('');
  $('#teamCards').innerHTML=team.map(m=>`<article class="vol-card person">${avatar(m.name,m.colour)}<h3>${esc(m.name)}</h3><p class="person-role">${esc(m.role_label)} · ${esc(m.area)}</p><p>${esc(m.bio)}</p><p class="chips">${String(m.interests).split(',').map(i=>`<span>${esc(i.trim())}</span>`).join('')}</p><p><strong>${esc(m.buddy)}</strong><br>Usually: ${esc(m.availability)}</p></article>`).join('')||'<p>No team profiles for this role yet.</p>';
  $('#boardFeed').innerHTML=ann.map(a=>`<article class="feed-item ${a.pinned?'pinned':''}">${avatar(a.author)}<div><p class="feed-meta">${esc(a.kind)} · ${when(a.created_at)}${a.pinned?' · 📌 Pinned':''}</p><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><p class="feed-author">${esc(a.author)}</p></div></article>`).join('')||'<p>Nothing on the board yet.</p>';
  $('#threadFeed').innerHTML=threads.map(t=>`<article class="feed-item thread"><div class="thread-main"><p class="feed-meta">${esc(t.topic)} · ${when(t.created_at)} · ${(t.posts||[]).length} replies</p><h3>${esc(t.title)}</h3><p>${esc(t.body)}</p><p class="feed-author">${avatar(t.author)} ${esc(t.author)}</p>
    ${(t.posts||[]).map(x=>`<div class="reply">${avatar(x.author)}<p><b>${esc(x.author)}</b> ${esc(x.body)}</p></div>`).join('')}
    <form class="reply-form" data-thread="${esc(t.id)}"><label class="sr-only" for="reply-${esc(t.id)}">Reply to ${esc(t.title)}</label><input id="reply-${esc(t.id)}" name="body" maxlength="800" placeholder="Reply with themes/learning only…" required><button type="submit">Reply</button></form></div></article>`).join('')||'<p>No discussions yet.</p>';
  document.querySelectorAll('.reply-form').forEach(f=>f.onsubmit=async e=>{e.preventDefault();
    await community({type:'reply',thread_id:f.dataset.thread,body:new FormData(f).get('body')},null);});
  $('#circleCards').innerHTML=circles.map(c=>card(c.kind,c.title,c.detail,`<p><strong>Who:</strong> ${esc(c.members)}</p><p><strong>Next:</strong> ${esc(c.next_meet)}</p>`)).join('')||'<p>No circles for this role yet.</p>';
  $('#swapFeed').innerHTML=swaps.map(x=>`<article class="feed-item">${avatar(x.author)}<div><p class="feed-meta">${esc(x.kind)} · ${esc(x.when_label)} · ${esc(x.status)}</p><h3>${esc(x.title)}</h3><p>${esc(x.detail)}</p><p class="feed-author">${esc(x.author)}</p></div></article>`).join('')||'<p>No open swaps.</p>';
  $('#shoutoutFeed').innerHTML=shouts.map(x=>`<article class="feed-item shout">${avatar(x.author)}<div><p class="feed-meta">💛 Thank you · ${when(x.created_at)}</p><h3>${esc(x.recipient)}</h3><p>${esc(x.body)}</p><p class="feed-author">${esc(x.author)} <button type="button" class="heart" data-heart="${x.id}" aria-label="Send thanks to ${esc(x.recipient)}">💛 ${x.hearts}</button></p></div></article>`).join('')||'<p>No shoutouts yet.</p>';
  document.querySelectorAll('[data-heart]').forEach(b=>b.onclick=()=>community({type:'heart',id:Number(b.dataset.heart)},null));
  $('#pollCards').innerHTML=polls.map(pl=>{const total=pl.options.reduce((a,o)=>a+o.votes,0)||1;
    return `<article class="vol-card poll"><span class="badge">Poll · closes ${esc(pl.closes_at)}</span><h3>${esc(pl.question)}</h3><p>${esc(pl.detail)}</p>
    ${pl.options.map(o=>`<button type="button" class="poll-option ${pl.myVote===o.id?'chosen':''}" data-poll="${esc(pl.id)}" data-option="${esc(o.id)}" aria-pressed="${pl.myVote===o.id}"><span>${esc(o.label)}${pl.myVote===o.id?' ✓':''}</span><span>${o.votes} · ${Math.round(o.votes/total*100)}%</span><i style="width:${Math.round(o.votes/total*100)}%"></i></button>`).join('')}
    <p class="feed-meta">${total} dummy votes</p></article>`}).join('')||'<p>No polls for this role.</p>';
  document.querySelectorAll('.poll-option').forEach(b=>b.onclick=()=>community({type:'vote',poll_id:b.dataset.poll,option_id:b.dataset.option},null));
  $('#docCards').innerHTML=docs.map(d=>card(d.status,d.title,d.detail,`<p><strong>Owner:</strong> ${esc(d.owner)}</p><p><span class="badge">Workspace link placeholder</span></p>`)).join('')||'<p>No shared documents for this role.</p>';
  $('#digestFeed').innerHTML=notes.map(n=>`<article class="feed-item">${avatar(n.kind)}<div><p class="feed-meta">${esc(n.kind)} · ${when(n.created_at)}</p><h3>${esc(n.title)}</h3><p>${esc(n.detail)}</p></div></article>`).join('')||'<p>Your digest is empty.</p>';

  const ws=data.workspace||[];
  $('#workspaceCards').innerHTML=ws.map(w=>`<article class="vol-card workspace-card"><span class="ws-icon">${icon(w.icon)}</span><span class="badge">Google ${esc(w.product)}</span><h3>${esc(w.title)}</h3><p>${esc(w.detail)}</p><p class="feed-meta">${esc(w.status)}</p><p><a href="${esc(w.href)}" target="_blank" rel="noopener" data-workspace="${esc(w.product)}">Open dummy integration <span aria-hidden="true">↗</span><span class="sr-only">(opens in a new tab)</span></a></p></article>`).join('')||'<p>No Workspace placeholders for this role.</p>';
  document.querySelectorAll('[data-workspace]').forEach(a=>a.addEventListener('click',()=>{
    api('/api/community',{method:'POST',body:JSON.stringify({type:'workspace',product:a.dataset.workspace})})
      .then(d=>{const el=$('#workspaceResult');if(el)el.textContent=d.message}).catch(()=>{});
  }));
  /* Month calendar preview from dummy sessions */
  const cal=$('#monthCalendar');
  if(cal){
    const first=data.sessions[0]?new Date(data.sessions[0].starts_at):new Date();
    const y=first.getFullYear(),m=first.getMonth();
    const startDay=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate();
    const byDay={};data.sessions.forEach(x=>{const d=new Date(x.starts_at);if(d.getFullYear()===y&&d.getMonth()===m)(byDay[d.getDate()]??=[]).push(x)});
    let cells='';for(let i=0;i<startDay;i++)cells+='<span class="cal-cell empty"></span>';
    for(let d=1;d<=days;d++)cells+=`<span class="cal-cell ${byDay[d]?'has':''}"><strong>${d}</strong>${(byDay[d]||[]).map(x=>`<small>${esc(x.kind)}</small>`).join('')}</span>`;
    cal.innerHTML=`<h3>${icon('calendar-days')} ${first.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h3><div class="cal-head">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span>${d}</span>`).join('')}</div><div class="cal-grid">${cells}</div><p class="feed-meta">Dummy sessions · Google Calendar placeholder mirrors this later</p>`;
  }
  /* Team table view */
  const tt=$('#teamTable');
  if(tt)tt.innerHTML=`<div class="table-wrap"><table class="team-table"><thead><tr><th>Name</th><th>Role</th><th>Area</th><th>Buddy/mentor</th><th>Usually</th></tr></thead><tbody>${team.map(m=>`<tr><td>${avatar(m.name,m.colour)} ${esc(m.name)}</td><td>${esc(m.role_label)}</td><td>${esc(m.area)}</td><td>${esc(m.buddy)}</td><td>${esc(m.availability)}</td></tr>`).join('')}</tbody></table></div>`;
  const auditSection=$('#audit');if(auditSection)auditSection.hidden=data.role!=='admin';
  bindFiles();
}
let searchTimer;
$('#roleSelect').addEventListener('change',()=>{activeTag='all';$('#resourceSearch').value='';load().catch(()=>closed('The portal service could not be reached. The portal remains closed.'))});
$('#resourceSearch').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(searchResources,250)});
$('#availabilityForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const days=[...e.target.querySelectorAll('input[name=day]:checked')].map(x=>x.value);
  const interest=e.target.interest.value;
  const out=$('#availabilityResult');
  if(!days.length){out.textContent='Choose at least one day first.';return}
  out.textContent='Saving dummy availability…';
  try{
    const d=await api('/api/availability',{method:'POST',body:JSON.stringify({role:$('#roleSelect').value,days,interest})});
    out.textContent=d.message+' Reference '+d.id+'.';
    if($('#roleSelect').value==='admin')loadAudit();
  }catch{out.textContent='That could not be saved. Please sign in again and retry.'}
});

bindComposer('#boardForm',f=>({type:'announcement',title:f.get('title'),body:f.get('body'),kind:'Board'}));
bindComposer('#threadForm',f=>({type:'thread',title:f.get('title'),body:f.get('body'),topic:'Team discussion'}));
bindComposer('#shoutoutForm',f=>({type:'shoutout',recipient:f.get('recipient'),body:f.get('body')}));
bindComposer('#swapForm',f=>({type:'swap',kind:f.get('kind'),title:f.get('title'),body:f.get('body'),when_label:f.get('when_label')}));

const teamCardsBtn=$('#teamCardsBtn'),teamTableBtn=$('#teamTableBtn');
function setTeamView(table){
  $('#teamCards').hidden=table;$('#teamTable').hidden=!table;
  teamCardsBtn?.setAttribute('aria-pressed',String(!table));
  teamTableBtn?.setAttribute('aria-pressed',String(table));
}
teamCardsBtn?.addEventListener('click',()=>setTeamView(false));
teamTableBtn?.addEventListener('click',()=>setTeamView(true));
document.querySelectorAll('.editor-toolbar button').forEach(b=>b.addEventListener('click',()=>{
  const ta=document.querySelector('#boardForm textarea[name=body]');if(!ta)return;
  const start=ta.selectionStart,end=ta.selectionEnd,sel=ta.value.slice(start,end)||'text';
  const wrapped=b.dataset.format==='bold'?`**${sel}**`:b.dataset.format==='italic'?`_${sel}_`:
    b.dataset.format==='list'?`\n- ${sel}`:`\n## ${sel}\n`;
  ta.setRangeText(wrapped,start,end,'end');ta.focus();
}));

/* ===== Portal revamp 2026-12-29: app shell, five destinations, Today, search =====
   Reorganisation only: same Worker/D1/R2/Workspace/handbook/poster backend. */
const VIEWS=['today','team','calendar','learn','more'];
const VIEW_META={today:['Today','What’s next and what needs you'],team:['Team','People, board, discussions and circles'],calendar:['Calendar','Sessions, swaps and availability'],learn:['Learn','Training, resources and safeguarding'],more:['More','Documents, tools, Workspace and contacts']};
const SECTION_VIEW={home:'today',today:'today',team:'team',directory:'team',board:'team',discussions:'team',circles:'team',shoutouts:'team',polls:'team',calendar:'calendar',sessions:'calendar',availability:'calendar',learn:'learn',catalogue:'learn',resources:'learn',supervision:'learn',worried:'learn','steady-support':'learn','practice-handbook':'learn',policies:'learn',more:'more',documents:'more',poster:'more',workspace:'more',digest:'more',forms:'more',updates:'more',contacts:'more',audit:'more'};
const SECTION_EL={directory:'team',sessions:'calendar','steady-support':'practice-handbook',worried:'practice-handbook'};
const VIEW_SECTIONS={team:[['directory','Directory','Dummy volunteer profiles and buddies'],['board','Board','Announcements, asks and notices'],['discussions','Discussions','Practice themes and shared learning'],['circles','Circles','Buddies, mentors and supervision circles'],['shoutouts','Thanks','Shoutouts and appreciation'],['polls','Polls','Quick team choices']],
calendar:[['sessions','Sessions & swaps','Upcoming sessions and cover requests'],['availability','Availability','Days you could usually help']],
learn:[['catalogue','Training','Courses and pathways'],['resources','Resources','Searchable guides and downloads'],['practice-handbook','Practice handbook','Scenarios, micro-drills, phrase/record lab and escalation guidance'],['supervision','Supervision','Reflective practice and circles'],['policies','Safeguarding','Policies and escalation route']],
more:[['documents','Documents','Shared dummy documents'],['poster','QR poster','Flyer-style poster generator'],['workspace','Workspace','Dummy Google Workspace tools'],['digest','Digest','Calm weekly notifications preview'],['forms','Expenses & forms','Dummy forms and guides'],['updates','Updates','Portal and charity updates'],['contacts','Contacts','Contacts and escalation routes'],['audit','Audit','Admin preview and dummy submissions']]};
let activeView='today',activeSection='today';
function ensureRouteChrome(){
  let bar=document.getElementById('routeBar');
  if(!bar){
    bar=document.createElement('div');bar.id='routeBar';bar.className='route-bar';
    const portalEl=document.getElementById('portal');
    portalEl.insertBefore(bar,portalEl.firstElementChild);
  }
  let overview=document.getElementById('viewOverview');
  if(!overview){
    overview=document.createElement('section');overview.id='viewOverview';overview.className='vol-section view-overview';overview.hidden=true;
    bar.after(overview);
  }
  return {bar,overview};
}
function showView(view,section){
  if(!VIEWS.includes(view))view='today';
  const subs=(VIEW_SECTIONS[view]||[]).filter(([id])=>id!=='audit'||data?.role==='admin');
  const isPanel=view!=='today'&&subs.some(([id])=>id===section);
  activeView=view;activeSection=isPanel?section:view;
  const {bar,overview}=ensureRouteChrome();
  const panelId=isPanel?(SECTION_EL[section]||section):null;
  document.querySelectorAll('#portal [data-view]').forEach(el=>{
    el.hidden=view==='today'?el.id!=='today':(!isPanel||el.id!==panelId||(el.id==='audit'&&data?.role!=='admin'));
  });
  document.querySelectorAll('[data-view-link]').forEach(a=>{
    const on=a.dataset.viewLink===view;
    a.classList.toggle('active',on);
    if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  const viewLabel=VIEW_META[view][0];
  const sectionLabel=isPanel?subs.find(([id])=>id===section)[1]:null;
  bar.innerHTML=view==='today'
    ?`<nav class="breadcrumbs" aria-label="Breadcrumb"><span aria-current="page">Today</span></nav>`
    :`<button type="button" class="route-back" data-route-back>← Back</button><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#today">Today</a><span aria-hidden="true">›</span>${isPanel?`<a href="#${view}">${viewLabel}</a><span aria-hidden="true">›</span><span aria-current="page">${sectionLabel}</span>`:`<span aria-current="page">${viewLabel}</span>`}</nav>`;
  bar.querySelector('[data-route-back]')?.addEventListener('click',()=>{
    if(isPanel)location.hash='#'+view;
    else if(history.length>1)history.back();
    else location.hash='#today';
  });
  document.querySelectorAll('.subnav').forEach(n=>n.remove());
  if(view!=='today'){
    const nav=document.createElement('nav');nav.className='subnav';nav.setAttribute('aria-label',viewLabel+' sections');
    nav.innerHTML=`<a href="#${view}" class="${!isPanel?'active':''}" ${!isPanel?'aria-current="page"':''}>Overview</a>`+
      subs.map(([id,label])=>`<a href="#${id}" class="${id===section?'active':''}" ${id===section?'aria-current="page"':''}>${label}</a>`).join('');
    bar.after(nav);
    overview.hidden=isPanel;
    if(!isPanel){
      overview.innerHTML=`<div class="section-head"><p class="feed-meta">${viewLabel}</p><h2 tabindex="-1">${viewLabel}</h2><p>${VIEW_META[view][1]}. Choose one thing — only that panel opens.</p></div><div class="overview-grid">${subs.map(([id,label,desc])=>`<a class="overview-card" href="#${id}"><strong>${label}</strong><span>${desc}</span><em>Open →</em></a>`).join('')}</div>`;
    }
  }else overview.hidden=true;
  document.title=(sectionLabel?sectionLabel+' · ':'')+viewLabel+' — Volunteers · Bereavement Care prototype';
  window.scrollTo({top:0,behavior:'auto'});
}
function routeFromHash(){
  const raw=(location.hash||'#today').slice(1);
  const id=(raw==='steady-support'||raw==='worried')?'practice-handbook':raw;
  showView(SECTION_VIEW[raw]||SECTION_VIEW[id]||'today',id);
}
window.addEventListener('hashchange',()=>{if(!portal.hidden)routeFromHash()});
/* Composers behind buttons: lists first, creation on demand */
const COMPOSER_LABELS={boardForm:'Post to the board',threadForm:'Start a discussion',swapForm:'Ask for cover or offer help',shoutoutForm:'Thank someone'};
function setupComposers(){
  Object.entries(COMPOSER_LABELS).forEach(([id,label])=>{
    const form=document.getElementById(id);if(!form||form.dataset.sheet)return;
    form.dataset.sheet='1';form.hidden=true;form.classList.add('composer-sheet');
    const btn=document.createElement('button');btn.type='button';btn.className='btn btn-main composer-open';
    btn.textContent='+ '+label;btn.setAttribute('aria-expanded','false');btn.dataset.opens=id;
    btn.addEventListener('click',()=>{form.hidden=!form.hidden;btn.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)form.querySelector('input,textarea,select')?.focus()});
    form.before(btn);
  });
}
function openComposer(id){
  const form=document.getElementById(id);if(!form)return;
  form.hidden=false;
  document.querySelector(`[data-opens="${id}"]`)?.setAttribute('aria-expanded','true');
  form.querySelector('input,textarea,select')?.focus({preventScroll:true});
}
document.querySelectorAll('[data-open-composer]').forEach(b=>b.addEventListener('click',()=>{
  location.hash='#'+b.dataset.goto;
  setTimeout(()=>openComposer(b.dataset.openComposer),60);
}));
/* Today dashboard */
function renderToday(){
  const el=$('#todayCards');if(!el||!data)return;
  const role=roles[data.role]||roles.listener;
  const hour=new Date().getHours();
  $('#todayGreeting').textContent=(hour<12?'Good morning':hour<18?'Good afternoon':'Good evening')+' — Today';
  $('#todaySub').textContent=`Previewing as ${role.title.toLowerCase()}. ${role.focus.join(' · ')}.`;
  const s=data.sessions?.[0],swaps=(data.swaps||[]).filter(x=>x.status==='open'),
    polls=data.polls||[],ann=data.announcements||[],threads=data.threads||[],courses=data.courses||[];
  const attention=[];
  if(swaps.length)attention.push(`<li><a href="#sessions">${swaps.length} open cover/swap request${swaps.length>1?'s':''}</a> — ${esc(swaps[0].title)}</li>`);
  if(polls.length)attention.push(`<li><a href="#polls">${polls.length} team poll${polls.length>1?'s':''} open</a> — ${esc(polls[0].question)}</li>`);
  if(ann.length)attention.push(`<li><a href="#board">Latest board post</a> — ${esc(ann[0].title)}</li>`);
  el.innerHTML=`
  <article class="today-card next"><p class="feed-meta">Next session</p><h3>${esc(s?.title||'No sessions yet')}</h3>
  <p>${s?esc(fmtDate(s.starts_at))+' · '+esc(s.venue):'Sessions will appear here.'}</p>
  <p><a href="#sessions">Calendar & swaps →</a></p></article>
  <article class="today-card"><p class="feed-meta">Needs attention</p>
  ${attention.length?`<ul class="attention">${attention.join('')}</ul>`:'<p>Nothing needs you right now.</p>'}</article>
  <article class="today-card"><p class="feed-meta">Latest discussion</p><h3>${esc(threads[0]?.title||'No discussions yet')}</h3>
  <p>${esc(threads[0]?.body||'')}</p><p><a href="#discussions">Join the discussion →</a></p></article>
  <article class="today-card"><p class="feed-meta">Training</p><h3>${courses.length} course${courses.length===1?'':'s'} in your pathway</h3>
  <p>${esc(courses[0]?.title||'Training catalogue')}</p><p><a href="#catalogue">Training catalogue →</a> · <a href="#practice-handbook">Practice handbook practice →</a></p></article>
  <article class="today-card safeguarding-card"><p class="feed-meta">Always visible</p><h3>Safeguarding</h3>
  <p>Immediate danger: <a href="tel:999"><strong>999</strong></a>. Office Mon, Wed & Thu 9am–3pm, <a href="tel:02084275720">020 8427 5720</a>.</p>
  <p><a href="#policies">Policies & escalation →</a></p></article>`;
}
/* Global search across portal content */
function searchIndex(){
  const items=[];
  const add=(kind,title,text,hash)=>{if(title)items.push({kind,title:String(title),text:String(text||''),hash})};
  Object.entries(VIEW_SECTIONS).forEach(([view,subs])=>subs.forEach(([id,label])=>add('Section',label,view,id)));
  add('Section','Today','dashboard next session needs attention','today');
  (data?.team||[]).forEach(m=>add('Person',m.name,`${m.role_label} ${m.area} ${m.interests}`,'directory'));
  (data?.announcements||[]).forEach(a=>add('Board',a.title,a.body,'board'));
  (data?.threads||[]).forEach(t=>add('Discussion',t.title,t.body,'discussions'));
  (data?.sessions||[]).forEach(s=>add('Session',s.title,`${s.kind} ${s.venue} ${s.detail}`,'sessions'));
  (data?.courses||[]).forEach(c=>add('Training',c.title,c.detail,'catalogue'));
  (data?.resources||[]).forEach(r=>add('Resource',r.title,`${r.tags} ${r.detail}`,'resources'));
  (data?.policies||[]).forEach(p=>add('Policy',p.title,p.detail,'policies'));
  (data?.docs||[]).forEach(d=>add('Document',d.title,d.detail,'documents'));
  (data?.contacts||[]).forEach(c=>add('Contact',c.title,`${c.route} ${c.detail}`,'contacts'));
  (data?.workspace||[]).forEach(w=>add('Workspace',w.title,w.detail,'workspace'));
  add('Tool','QR poster generator','poster noticeboard venue language print','poster');
  add('Tool','Practice handbook','safeguarding scenarios handbook escalation worried steady guidance practice microdrills phrase record sbar','practice-handbook');
  add('Tool','Availability','rota days interest','availability');
  return items;
}
function renderPortalSearch(q){
  const box=$('#portalSearchResults');if(!box)return;
  const needle=q.trim().toLowerCase();
  const hits=(needle?searchIndex().filter(i=>(i.kind+' '+i.title+' '+i.text).toLowerCase().includes(needle)):searchIndex().filter(i=>i.kind==='Section'||i.kind==='Tool')).slice(0,12);
  box.innerHTML=hits.length?hits.map(i=>`<a class="ps-hit" role="option" href="#${i.hash}"><span class="badge soft">${esc(i.kind)}</span><span><strong>${esc(i.title)}</strong><small>${esc(i.text.slice(0,90))}</small></span></a>`).join('')
    :'<p class="ps-empty">Nothing found. Try safeguarding, buddy, poster or expenses.</p>';
  box.querySelectorAll('.ps-hit').forEach(a=>a.addEventListener('click',()=>$('#portalSearch')?.close()));
}
$('#portalSearchBtn')?.addEventListener('click',()=>{
  const d=$('#portalSearch');if(!d)return;
  renderPortalSearch('');d.showModal();$('#portalSearchInput')?.focus();
});
$('#portalSearchInput')?.addEventListener('input',e=>renderPortalSearch(e.target.value));
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!portal.hidden){e.preventDefault();$('#portalSearchBtn')?.click()}
});
/* Shell state hooks: wrap open/closed/renderAll without touching backend logic */
const _renderAll=renderAll;
renderAll=function(){_renderAll();renderToday();setupComposers();routeFromHash()};
const _open=open;
open=async function(t){await _open(t);document.body.classList.add('portal-open');
  const dot=$('#avatarDot');if(dot&&email)dot.textContent=email.slice(0,1).toUpperCase();routeFromHash()};
const _closed=closed;
closed=function(msg){document.body.classList.remove('portal-open');_closed(msg)};

tryStored();initGoogle();
})();
