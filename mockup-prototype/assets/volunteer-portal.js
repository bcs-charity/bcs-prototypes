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
let handbook=null,handbookScenario=null,handbookStep=0,handbookAnswers=[];
async function loadHandbook(){
  const root=$('#handbookRoot');if(!root)return;
  try{
    handbook=await api('/api/handbook?role='+encodeURIComponent($('#roleSelect').value));
    handbookScenario=null;handbookStep=0;handbookAnswers=[];
    renderHandbook();
  }catch{root.innerHTML='<p>The dummy handbook simulator could not be loaded from the portal service. Safeguarding policies above remain visible; real concerns use the charity route, not this prototype.</p>'}
}
function handbookList(items){return `<ul>${(items||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}
function renderHandbook(){
  const root=$('#handbookRoot');if(!root||!handbook)return;
  if(handbookScenario){renderScenario();return}
  root.innerHTML=`
    <h3>Practice a dummy scenario</h3>
    <div class="vol-grid handbook-scenarios">${handbook.scenarios.map(s=>`<article class="vol-card"><span class="badge">Dummy scenario · ${s.steps.length} decisions</span><h3>${esc(s.title)}</h3><p>${esc(s.context)}</p><button type="button" class="handbook-start" data-scenario="${esc(s.id)}">Start scenario</button></article>`).join('')}</div>
    <h3>Handbook chapters</h3>
    <label class="handbook-search">Search handbook <input id="handbookSearch" type="search" placeholder="suicide, child, domestic, language, records…"></label>
    <div id="handbookChapters">${handbook.chapters.map(ch=>`<details class="handbook-chapter" data-search="${esc((ch.title+' '+ch.summary+' '+ch.points.join(' ')).toLowerCase())}"><summary>${esc(ch.title)}</summary><p><strong>${esc(ch.summary)}</strong></p>${handbookList(ch.points)}<div class="handbook-say"><div><h4>Say</h4>${handbookList(ch.say)}</div><div><h4>Avoid</h4>${handbookList(ch.avoid)}</div></div></details>`).join('')}</div>
    <details class="handbook-chapter"><summary>Dave/trustee checks before real use</summary>${handbookList(handbook.daveChecks)}</details>
    <details class="handbook-chapter"><summary>Prior-art sources used</summary><ul>${handbook.sources.map(x=>`<li><a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.title)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></details>`;
  root.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{
    handbookScenario=handbook.scenarios.find(s=>s.id===b.dataset.scenario);
    handbookStep=0;handbookAnswers=[];renderScenario();
    $('#worried').scrollIntoView({behavior:'smooth',block:'start'});
  });
  const search=$('#handbookSearch');
  if(search)search.addEventListener('input',()=>{
    const q=search.value.trim().toLowerCase();
    root.querySelectorAll('.handbook-chapter[data-search]').forEach(d=>{d.hidden=Boolean(q&&!d.dataset.search.includes(q))});
  });
}
function renderScenario(feedback=''){
  const root=$('#handbookRoot'),s=handbookScenario;if(!root||!s)return;
  if(handbookStep>=s.steps.length){renderScenarioComplete();return}
  const step=s.steps[handbookStep];
  root.innerHTML=`<article class="vol-card handbook-run">
    <span class="badge">Dummy scenario · decision ${handbookStep+1} of ${s.steps.length}</span>
    <h3>${esc(s.title)}</h3><p>${esc(s.context)}</p>
    <progress value="${handbookStep}" max="${s.steps.length}" aria-label="Scenario progress"></progress>
    ${feedback?`<p class="handbook-feedback" role="status">${esc(feedback)}</p>`:''}
    <h4>${esc(step.prompt)}</h4>
    <div class="handbook-choices">${step.choices.map(c=>`<button type="button" data-choice="${esc(c.id)}">${esc(c.text)}</button>`).join('')}</div>
    <p><button type="button" class="handbook-secondary" id="handbookExit">Back to scenarios</button></p>
  </article>`;
  root.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
    const picked=step.choices.find(c=>c.id===b.dataset.choice);
    handbookAnswers.push(picked.id);handbookStep++;
    renderScenario(`${picked.level==='best'?'Best practice':picked.level==='caution'?'Caution':'Unsafe'}: ${picked.feedback}`);
  });
  $('#handbookExit').onclick=()=>{handbookScenario=null;renderHandbook()};
}
async function renderScenarioComplete(){
  const root=$('#handbookRoot'),s=handbookScenario;if(!root||!s)return;
  const levels=s.steps.map((step,i)=>step.choices.find(c=>c.id===handbookAnswers[i])?.level);
  const best=levels.filter(x=>x==='best').length;
  root.innerHTML=`<article class="vol-card handbook-run"><span class="badge">Dummy scenario complete</span>
    <h3>${esc(s.title)}</h3><p><strong>${best} of ${s.steps.length}</strong> decisions matched best practice. This is learning, not a pass/fail judgement.</p>
    <p>${esc(s.takeaway)}</p><p class="form-result" id="handbookCompleteResult">Recording dummy completion…</p>
    <p><button type="button" class="handbook-start" id="handbookAgain">Try again</button> <button type="button" class="handbook-secondary" id="handbookBack">All scenarios & handbook</button></p></article>`;
  $('#handbookAgain').onclick=()=>{handbookStep=0;handbookAnswers=[];renderScenario()};
  $('#handbookBack').onclick=()=>{handbookScenario=null;renderHandbook()};
  try{
    const d=await api('/api/handbook/complete',{method:'POST',body:JSON.stringify({scenarioId:s.id,answers:handbookAnswers})});
    $('#handbookCompleteResult').textContent=d.message;
  }catch{$('#handbookCompleteResult').textContent='Dummy completion could not be recorded; no real case details were sent.'}
}
function renderAll(){
  if(!data)return;
  const role=roles[data.role]||roles.listener;
  $('#roleIntro').innerHTML=`<h2>${esc(role.title)}</h2><p>${esc(role.text)}</p><p><strong>First things:</strong> ${esc(role.focus.join(' · '))}</p><p><span class="badge">Dummy data</span> Served from the authenticated portal service after Google verification. No real personal or client data.</p>`;
  $('#homeCards').innerHTML=[
    card('Start here','Your role preview',role.text),
    card('Office','Office hours','Monday, Wednesday and Thursday, 9am–3pm. Call 020 8427 5720; leave a message outside those hours.'),
    card('Always visible','Safeguarding','Policies and escalation route are one tap away in this portal.','<p><a href="#policies">Safeguarding →</a> · <a href="#worried">I’m worried simulator →</a></p>'),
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
tryStored();initGoogle();
})();
