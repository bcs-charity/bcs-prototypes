(()=>{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
async function share(title,text){const url=location.href;if(navigator.share){try{await navigator.share({title,text,url});return 'Shared.'}catch(e){if(e.name==='AbortError')return 'Sharing cancelled.'}}try{await navigator.clipboard.writeText(text+'\n'+url);return 'Copied — paste it wherever you like.'}catch(e){return 'Copy this page address to share: '+url}}
// My plan
const planRoot=$('[data-plan]');
if(planRoot){
 let plan=load('bcs-my-plan',null);
 if(!plan||!Array.isArray(plan.steps)||!plan.steps.length){
  const guided=load('bcs-guided-next-step',null);
  plan=guided?{title:guided.title,steps:[{id:'g0',text:guided.label,href:guided.href,done:false},{id:'g1',text:'Open the practical checklist',href:'practical-checklist.html',done:false}]}
  :{title:'Your next steps',steps:[
   {id:'s1',text:'Find my next step with the guided three taps',href:'get-help.html',done:false},
   {id:'s2',text:'Look at the next drop-in group',href:'drop-in-support-groups.html#next-sessions',done:false},
   {id:'s3',text:'Listen to one short recording',href:'listen.html',done:false},
   {id:'s4',text:'Open the practical checklist when paperwork feels pressing',href:'practical-checklist.html',done:false}]};
 }
 const list=$('[data-plan-list]'),count=$('[data-plan-count]'),bar=$('[data-plan-bar]'),status=$('[data-plan-status]');
 $('[data-plan-title]').textContent=plan.title||'Your next steps';
 const render=()=>{const done=plan.steps.filter(s=>s.done).length;count.textContent=`${done} of ${plan.steps.length} done`;bar.style.width=(plan.steps.length?done/plan.steps.length*100:0)+'%';
  list.innerHTML=plan.steps.map((s,i)=>`<li class="plan-item ${s.done?'done':''}"><input type="checkbox" id="plan-${i}" data-i="${i}" ${s.done?'checked':''}><div><label for="plan-${i}">${esc(s.text)}</label>${s.href?`<br><a href="${esc(s.href)}">Open →</a>`:''}</div><button class="plan-remove" type="button" data-remove="${i}" aria-label="Remove step: ${esc(s.text)}">×</button></li>`).join('')||'<li class="plan-item">No steps yet — add one below, or use the guided three taps.</li>';
  $$('input[type=checkbox]',list).forEach(c=>c.addEventListener('change',()=>{plan.steps[+c.dataset.i].done=c.checked;save('bcs-my-plan',plan);render()}));
  $$('[data-remove]',list).forEach(b=>b.addEventListener('click',()=>{plan.steps.splice(+b.dataset.remove,1);save('bcs-my-plan',plan);render()}));};
 render();
 $('[data-plan-add]').addEventListener('submit',e=>{e.preventDefault();const inp=$('#planNew'),v=inp.value.trim();if(!v)return;plan.steps.push({id:'u'+Date.now(),text:v,done:false});inp.value='';save('bcs-my-plan',plan);render();status.textContent='Step added and saved on this device only.'});
 $('[data-plan-print]').addEventListener('click',()=>window.print());
 $('[data-plan-share]').addEventListener('click',async()=>{status.textContent=await share('My Bereavement Care plan',plan.title+':\n'+plan.steps.map(s=>(s.done?'✓ ':'○ ')+s.text).join('\n'))});
 $('[data-plan-clear]').addEventListener('click',()=>{try{localStorage.removeItem('bcs-my-plan');localStorage.removeItem('bcs-guided-next-step')}catch(e){}plan={title:'Your next steps',steps:[]};$('[data-plan-title]').textContent=plan.title;render();status.textContent='Plan cleared from this device.'});
}
// Practical checklist — prior art: timed horizons (Untangle/Cruse/GOV.UK), signpost only
const SECTIONS=[
 ['First days','Only the urgent things. Everything else can wait.',[
  ['Tell close family and friends, in your own time','One trusted person can pass the news on so you do not have to repeat it.'],
  ['Check whether the death needs reporting to a coroner','Hospital, GP or police will usually tell you. Sudden or unexplained deaths follow a different route.','https://www.gov.uk/after-a-death'],
  ['Find the will, if there is one, and any funeral wishes','Do not worry if you cannot find them straight away.'],
  ['Secure the home, post, pets and valuables','Ask someone you trust to help with practical cover.']]],
 ['Registering and Tell Us Once','Usually within 5 days in England, once you have the medical certificate.',[
  ['Register the death with the local register office','Book with the council for the area where the person died; Harrow and Hillingdon both offer appointments.','https://www.gov.uk/register-a-death'],
  ['Ask for the Tell Us Once reference','One service tells most government departments. The reference is valid for 28 days and does not cover banks or utilities.','https://www.gov.uk/after-a-death/organisations-you-need-to-contact-and-tell-us-once'],
  ['Order extra death certificates','Banks, insurers and pension providers often ask for certified copies.'],
  ['Keep a simple who-told log','Note who you told, when, and any reference numbers — grief makes details hard to hold.']]],
 ['Funeral','Choices and costs, without pressure.',[
  ['Choose burial or cremation and a funeral director, if using one','Compare prices; funeral directors must publish price lists. You can also arrange parts yourself.'],
  ['Check for help with funeral costs','Funeral Expenses Payment may help if you receive certain benefits.','https://www.gov.uk/funeral-payments'],
  ['Plan who to invite and how people will hear','Faith or cultural needs can be part of the service — ask, do not assume.']]],
 ['Money, benefits and organisations','Tell Us Once does not reach these.',[
  ['Tell banks and building societies','The free Death Notification Service can tell several banks at once.','https://www.deathnotificationservice.co.uk/'],
  ['Check benefits, pension and Bereavement Support Payment','Deadlines apply to some claims, so check early even if forms feel hard.','https://www.gov.uk/bereavement-support-payment'],
  ['Tell insurers, utilities, landlord or mortgage provider','Keep reference numbers in your who-told log.'],
  ['Get free money advice if debts or bills worry you','Citizens Advice and StepChange are free and confidential.','https://www.citizensadvice.org.uk/']]],
 ['Work, school and children','People around you may need telling once, clearly.',[
  ['Tell your employer and ask about bereavement leave','There is no single statutory bereavement leave for all adults; your contract and employer policy matter.'],
  ['Tell children’s school or nursery','Schools can watch for changes and offer flexibility; our children’s visitors can help.','children-and-young-people.html'],
  ['Tell clubs, faith community and regular groups','One message to a named contact is enough.']]],
 ['Belongings, digital life and later','No rush. Months later is fine.',[
  ['Sort belongings at your pace','There is no deadline for clothes, photos or keepsakes.'],
  ['Close or memorialise online accounts','Each platform has its own process; keep passwords and devices safe meanwhile.'],
  ['Note anniversaries and hard dates in My plan','Birthdays, anniversaries and Christmas can be planned for gently.','my-plan.html'],
  ['Come back for support whenever','Our support has no time limit — months or years later is welcome.','get-help.html']]]];
const checkRoot=$('[data-checklist]');
if(checkRoot){
 let ticks=load('bcs-practical-checklist',{});
 const wrap=$('[data-check-sections]'),count=$('[data-check-count]'),bar=$('[data-check-bar]'),status=$('[data-check-status]');
 wrap.innerHTML=SECTIONS.map(([title,intro,items],si)=>`<section class="check-section"><h3>${esc(title)}</h3><p>${esc(intro)}</p><ul class="plan-list">${items.map(([text,note,href],ii)=>{const id=si+'-'+ii;return `<li class="plan-item check-item ${ticks[id]?'done':''}"><input type="checkbox" id="check-${id}" data-id="${id}" ${ticks[id]?'checked':''}><div><label for="check-${id}">${esc(text)}</label><small>${esc(note)}</small>${href?`<a href="${esc(href)}" ${href.startsWith('http')?'target="_blank" rel="noopener noreferrer"':''}>Official information →</a>`:''}</div></li>`}).join('')}</ul></section>`).join('');
 const total=SECTIONS.reduce((n,s)=>n+s[2].length,0);
 const render=()=>{const done=Object.values(ticks).filter(Boolean).length;count.textContent=`${done} of ${total} done`;bar.style.width=(done/total*100)+'%';
  $$('.check-item',wrap).forEach(li=>{const c=$('input',li);li.classList.toggle('done',c.checked)});};
 $$('input[type=checkbox]',wrap).forEach(c=>c.addEventListener('change',()=>{ticks[c.dataset.id]=c.checked;save('bcs-practical-checklist',ticks);render()}));
 render();
 $$('[data-check-print]').forEach(b=>b.addEventListener('click',()=>window.print()));
 $('[data-check-share]').addEventListener('click',async()=>{status.textContent=await share('Practical checklist after a death','A timed, tickable checklist from Bereavement Care (prototype).')});
 $('[data-check-clear]').addEventListener('click',()=>{ticks={};save('bcs-practical-checklist',ticks);$$('input[type=checkbox]',wrap).forEach(c=>c.checked=false);render();status.textContent='Ticks cleared from this device.'});
}
})();
