(() => {
'use strict';
const CLIENT_ID='117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com';
const AUTH_API='https://bcs-possible2-api.jlscott-uk.workers.dev';
const ALLOWED=new Set(['jlscott.uk@gmail.com','davescott121@gmail.com','davescott@bereavementcareandsupport.co.uk']);
const TOKEN_KEY='bcs_react_cms_google_id';
const $=s=>document.querySelector(s);
const gate=$('#gate'),portal=$('#portal'),status=$('#gateStatus');
function payload(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return{}}}
function stored(){const t=localStorage.getItem(TOKEN_KEY)||'';if(!t||(payload(t).exp||0)*1000<Date.now()){localStorage.removeItem(TOKEN_KEY);return''}return t}
async function verify(token){
  const r=await fetch(AUTH_API+'/api/auth/me',{headers:{Authorization:'Bearer '+token}});
  if(!r.ok)throw new Error('not approved');
  const d=await r.json();const email=String(d.email||'').toLowerCase();
  if(!ALLOWED.has(email))throw new Error('not approved');
  localStorage.setItem(TOKEN_KEY,token);return email;
}
function open(email){gate.hidden=true;portal.hidden=false;$('#signedInEmail').textContent=email;renderAll()}
function closed(msg){portal.hidden=true;gate.hidden=false;status.textContent=msg}
async function tryStored(){const t=stored();if(!t){closed('Sign in with Jon or Dave’s Google account to preview the portal.');return}try{open(await verify(t))}catch{localStorage.removeItem(TOKEN_KEY);closed('That sign-in could not be verified. Please sign in again with Jon or Dave’s Google account.')}}
function initGoogle(){
  if(!window.google?.accounts?.id){setTimeout(initGoogle,250);return}
  google.accounts.id.initialize({client_id:CLIENT_ID,callback:async r=>{status.textContent='Verifying with the BCS Worker…';try{open(await verify(r.credential))}catch{closed('That Google account is not approved for this prototype, or verification failed. The portal remains closed.')}}});
  google.accounts.id.renderButton($('#googleButton'),{theme:'outline',size:'large',shape:'pill',text:'signin_with',width:'320'});
}
$('#signOut').addEventListener('click',()=>{localStorage.removeItem(TOKEN_KEY);window.google?.accounts?.id?.disableAutoSelect();closed('Signed out. Sign in with Jon or Dave’s Google account to preview the portal.');window.scrollTo({top:0,behavior:'smooth'})});

const roles={
 listener:{title:'Bereavement listener view',text:'Your next visits, supervision, listening resources and escalation route first. No client names or case notes in this prototype.',focus:['Next supervision','Listening resources','Safeguarding route']},
 children:{title:'Children’s visitor view',text:'Children and young people aged 5–17, young adults 18–25, school/home visiting preparation and child safeguarding first.',focus:['Children & Grief training','Child safeguarding','School liaison placeholder']},
 groups:{title:'Drop-in group volunteer view',text:'Group pattern, venues, welcome role and what to do if someone needs a private chat or urgent signposting.',focus:['Next groups','Venue list','Group leader placeholder']},
 office:{title:'Office / admin view',text:'Enquiries, rota interest, forms, updates and content placeholders. Real responses remain Dave/office/safeguarding only.',focus:['Office hours','Forms queue placeholder','Updates']},
 trainer:{title:'Trainer view',text:'Course catalogue, session planning, attendance/checklist placeholders and resources to adapt with Dave’s experience.',focus:['Initial training','Children & Grief','Session planner placeholder']},
 admin:{title:'Portal admin view',text:'Preview every role, edit placeholders later through CMS, and keep private records on an authenticated server — not this static page.',focus:['Role previews','Content placeholders','Access list placeholder']}
};
const card=(badge,title,text,href,label,real=false)=>`<article class="vol-card"><span class="badge ${real?'real':''}">${badge}</span><h3>${title}</h3><p>${text}</p>${href?`<p><a href="${href}">${label||'Open'} →</a></p>`:''}</article>`;
const sessions=[
 card('Real public pattern','Drop-in groups','Friendly groups across Harrow and Hillingdon. No appointment needed; check bank holidays and Christmas before travelling.','drop-in-support-groups.html#next-sessions','See next sessions',true),
 card('Placeholder','Initial Bereavement Training','Date, time, venue, trainer and booking interest to be confirmed by Dave. Public course information is already available.','training.html','Public course details'),
 card('Placeholder','Children & Grief course','For people who would like to work with bereaved children. Sponsorship and recent-bereavement rules apply.','training.html','Public course details'),
 card('Placeholder','Supervision session','Reflective practice date and facilitator placeholder. No client discussion details belong in the portal prototype.')
];
const courses=[
 card('Real public content','Initial Bereavement Training','For anyone interested in offering support to bereaved adults and children in their community or workplace. Sponsored by a professional group or individual; not accepted within two years of a close bereavement.','training.html','Course details',true),
 card('Real public content','Children & Grief','For anyone who would like to work with bereaved children, with sponsorship and the same recent-bereavement safeguard.','training.html','Course details',true),
 card('Placeholder pathway','Listener pathway','Induction, shadowing, first visits, supervision rhythm and refresher checklist — bones for Dave to shape.'),
 card('Placeholder pathway','Group volunteer pathway','Welcome role, private-chat boundaries, venue setup, escalation and group-leader development placeholders.'),
 card('Placeholder pathway','Office/admin pathway','Enquiry handling, confidentiality, form routing and office systems placeholders. Real responses stay restricted.'),
 card('Placeholder pathway','Trainer pathway','Session plans, materials, attendance and feedback placeholders; no invented accreditation claims.')
];
const resources=[
 {t:'Safeguarding children policy',d:'Public policy preview and PDF download.',tags:['safeguarding','children','policy'],h:'safeguarding-policies.html'},
 {t:'Safeguarding adults policy',d:'Public policy preview and PDF download.',tags:['safeguarding','adults','policy'],h:'safeguarding-policies.html'},
 {t:'Supporting children — Listen transcript',d:'Read the cleaned transcript beside the audio.',tags:['children','listen','transcript'],h:'transcripts/supporting-children.html'},
 {t:'What to expect — Listen transcript',d:'What support feels like and how contact works.',tags:['listening','listen','transcript'],h:'transcripts/what-to-expect.html'},
 {t:'What happens when you call',d:'Office hours, callback and first-contact reassurance.',tags:['office','listening','transcript'],h:'transcripts/what-happens-when-you-call.html'},
 {t:'Bereavement leaflet',d:'Public leaflet PDF for visitors and signposting.',tags:['leaflet','signposting','public'],h:'../improved-react/bereavement-care-leaflet.pdf'},
 {t:'Resources library',d:'Organisations, books, seasonal help and practical signposting.',tags:['signposting','books','public'],h:'resources.html'},
 {t:'Placeholder: visit preparation checklist',d:'Adaptable bones only — Dave to confirm what belongs here.',tags:['listener','placeholder','visits']},
 {t:'Placeholder: group welcome guide',d:'Adaptable bones only — venue, welcome and private-chat boundaries.',tags:['groups','placeholder','welcome']}
];
let activeTag='all';
function renderResources(){
 const q=$('#resourceSearch').value.trim().toLowerCase();
 const list=resources.filter(r=>(activeTag==='all'||r.tags.includes(activeTag))&&(!q||(r.t+' '+r.d+' '+r.tags.join(' ')).toLowerCase().includes(q)));
 $('#resourceCards').innerHTML=list.length?list.map(r=>card(r.tags.join(' · '),r.t,r.d,r.h,'Open resource',!r.t.startsWith('Placeholder'))).join(''):'<p>No resources match. Try safeguarding, children or listening.</p>';
 $('#resourceCount').textContent=list.length+' resource'+(list.length===1?'':'s')+' shown.';
 document.querySelectorAll('#tagButtons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tag===activeTag)));
}
function renderAll(){
 const role=roles[$('#roleSelect').value];
 $('#roleIntro').innerHTML=`<h2>${role.title}</h2><p>${role.text}</p><p><strong>First things:</strong> ${role.focus.join(' · ')}</p>`;
 $('#homeCards').innerHTML=[card('Start here','Your role preview',role.text),card('Real public content','Office hours','Monday, Wednesday and Thursday, 9am–3pm. Call 020 8427 5720; leave a message outside those hours.','contact-us-1.html','Contact office',true),card('Always visible','Safeguarding','Policies and escalation route are one tap away in this portal.',' #policies'.trim(),'Safeguarding'),card('Placeholder','Your checklist','Training, supervision and document checklist placeholders for Dave to adapt.')].join('');
 $('#sessionCards').innerHTML=sessions.join('');
 $('#courseCards').innerHTML=courses.join('');
 const tags=['all',...new Set(resources.flatMap(r=>r.tags))];
 $('#tagButtons').innerHTML=tags.map(t=>`<button type="button" data-tag="${t}" aria-pressed="${t===activeTag}">${t}</button>`).join('');
 document.querySelectorAll('#tagButtons button').forEach(b=>b.onclick=()=>{activeTag=b.dataset.tag;renderResources()});
 renderResources();
 $('#policyCards').innerHTML=[card('Real public content','Safeguarding policies','Children and adults policy previews with PDF downloads.','safeguarding-policies.html','Open policies',true),card('Real public content','Privacy policy','Public privacy information. Native-form/CMS wording remains documented for Dave checking.','privacy-policy.html','Open privacy',true),card('Placeholder','Designated lead route','Name, phone and out-of-hours route to be confirmed by Dave. Do not put case details in prototype forms.')].join('');
 $('#supervisionCards').innerHTML=[card('Placeholder','Next supervision','Date, facilitator and preparation prompts placeholder.'),card('Placeholder','Reflective practice','Themes and learning only — no identifiable client material.'),card('Real public content','Ongoing support','Public page says full training, additional children’s training, ongoing training/support and annual conference.','bereavement-supporters.html','Volunteer support',true)].join('');
 $('#formCards').innerHTML=[card('Placeholder','Expenses claim','Mileage, parking and receipt upload bones. Real claims need authenticated server storage.'),card('Placeholder','Availability update','Rota interest preview below; nothing is sent in this prototype.','#availability','Preview availability'),card('Real public content','Training enquiry','Use the public training page/form route for course enquiries.','training.html','Training enquiry',true),card('Placeholder','Incident / concern form','Safeguarding route placeholder only. Urgent risk: 999. No case details here.')].join('');
 $('#updateCards').innerHTML=[card('Prototype update','Portal bones ready','Roles, sessions, catalogue, resources, policies, supervision, availability, forms, updates and contacts are ready for Dave to reshape.'),card('Placeholder','Office notice','Bank holiday, venue change and training notice placeholders.'),card('Real public content','News & events','Public news, newsletters and previous events remain in the main prototype.','news.html','Open news',true)].join('');
 $('#contactCards').innerHTML=[card('Real public content','Office','The Lodge, 64 Pinner Road, Harrow HA1 4HZ. 020 8427 5720, Mon/Wed/Thu 9am–3pm.','contact-us-1.html','Contact',true),card('Placeholder','Supervision contact','Named supervisor and preferred contact route to be confirmed.'),card('Placeholder','Safeguarding escalation','Designated lead route placeholder. Immediate danger: 999.'),card('Urgent signposting','Samaritans / Childline','Samaritans 116 123 free 24 hours. Childline 0800 1111.','tel:116123','Call Samaritans',true)].join('');
}
$('#roleSelect').addEventListener('change',renderAll);
$('#resourceSearch').addEventListener('input',renderResources);
$('#availabilityForm').addEventListener('submit',e=>{e.preventDefault();const days=[...e.target.querySelectorAll('input[name=day]:checked')].map(x=>x.value);const interest=e.target.interest.value;$('#availabilityResult').textContent=days.length?`Preview only: ${interest} on ${days.join(', ')}. Nothing has been sent or stored by the charity.`:'Choose at least one day to preview. Nothing is sent.'});
tryStored();initGoogle();
})();
