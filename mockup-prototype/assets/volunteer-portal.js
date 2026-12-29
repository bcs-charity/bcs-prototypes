(() => {
'use strict';
/* Real portal frontend: static page holds no portal content. Dummy
   sessions/resources/policies/updates are fetched from the authenticated
   Cloudflare Worker only after server-side Google verification. */
const CLIENT_ID='117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com';
const API='https://bcs-volunteer-portal-api.jlscott-uk.workers.dev';
const ALLOWED=new Set(['jlscott.uk@gmail.com','davescott121@gmail.com','davescott@bereavementcareandsupport.co.uk']);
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
  if(role==='admin')loadAudit();
}
async function open(t){
  await verify(t);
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
function renderAll(){
  if(!data)return;
  const role=roles[data.role]||roles.listener;
  $('#roleIntro').innerHTML=`<h2>${esc(role.title)}</h2><p>${esc(role.text)}</p><p><strong>First things:</strong> ${esc(role.focus.join(' · '))}</p><p><span class="badge">Dummy data</span> Served from the authenticated portal service after Google verification. No real personal or client data.</p>`;
  $('#homeCards').innerHTML=[
    card('Start here','Your role preview',role.text),
    card('Office','Office hours','Monday, Wednesday and Thursday, 9am–3pm. Call 020 8427 5720; leave a message outside those hours.'),
    card('Always visible','Safeguarding','Policies and escalation route are one tap away in this portal.','<p><a href="#policies">Safeguarding →</a></p>'),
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
tryStored();initGoogle();
})();
