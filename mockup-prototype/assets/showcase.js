(() => {
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];

  // Language-first: suggest from browser, remember only explicit choice. No tracking, no auto-redirect.
  const langs = {ro:'Română',gu:'ગુજરાતી',pa:'ਪੰਜਾਬੀ',ta:'தமிழ்',ur:'اردو',pl:'Polski',ar:'العربية'};
  // Progressive disclosure (curated from Deft better-layout): the selector is
  // static HTML on every page, so it works even if this script is cached or
  // fails. This only adds outside-click / Escape closing.
  $$('.lang-selector').forEach(details => {
    const summary = $('summary', details);
    details.addEventListener('toggle', () => {
      if (!details.open) return;
      const close = event => {
        if (!details.contains(event.target)) { details.open = false; document.removeEventListener('click', close); }
      };
      document.addEventListener('click', close);
    });
    details.addEventListener('keydown', event => {
      if (event.key === 'Escape' && details.open) { details.open = false; summary?.focus(); }
    });
  });
  $$('[data-language-choice]').forEach(a => a.addEventListener('click', () => {
    try { localStorage.setItem('bcs-language', a.dataset.languageChoice); } catch(e) {}
  }));
  const suggestion = $('[data-language-suggestion]');
  if (suggestion) {
    let chosen = null;
    try { chosen = localStorage.getItem('bcs-language'); } catch(e) {}
    const browser = (navigator.language || 'en').slice(0,2).toLowerCase();
    const code = langs[chosen] ? chosen : (langs[browser] ? browser : null);
    if (code) {
      suggestion.hidden = false;
      suggestion.innerHTML = `<strong>${langs[code]}</strong> — translated information is available. ` +
        `<a href="?lang=${code}" hreflang="${code}" data-language-choice="${code}">Open ${langs[code]} information</a> · ` +
        `<a href="contact-us-1.html?lang=${code}" hreflang="${code}">Contact form in ${langs[code]}</a>. ` +
        `<span class="suggestion-boundary">Support is in English; no translators provided.</span>`;
    }
  }

  // Groups: deterministic next-session calculation from published recurrence.
  const groups = [
    {name:'Uxbridge Footprints', venue:"St Margaret's Church, Windsor Street, Uxbridge UB8 1AB", rule:'weekly', day:1, start:'10:30', end:'11:30', label:'Every Monday 10.30–11.30am', phone:'01895 258766'},
    {name:'Hillingdon', venue:'Dovetail Bereavement Support, Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon UB10 9LS', rule:'nth', nth:1, day:1, start:'10:00', end:'11:30', label:'First Monday 10–11.30am', phone:'07503 772428'},
    {name:'Mill Hill', venue:'Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA', rule:'nth', nth:2, day:1, start:'18:30', end:'20:00', label:'Second Monday 6.30–8pm', phone:'07773 618712'},
    {name:'Ickenham', venue:'St Giles Church Hall, 1 High Road, Ickenham UB10 8LE', rule:'nth', nth:3, day:1, start:'14:00', end:'15:30', label:'Third Monday 2–3.30pm', phone:'01895 622971'},
    {name:'Northwood', venue:'Holy Trinity Church Hall, Gateway Close, off Rickmansworth Road, Northwood HA6 2RP', rule:'nth', nth:3, day:2, start:'10:00', end:'12:00', label:'Third Tuesday 10am–12 noon', phone:'01923 822990'},
    {name:'Wealdstone', venue:'Holy Trinity Church, High Street, Wealdstone HA3 5QX', rule:'weekly', day:4, start:'10:30', end:'12:00', label:'Every Thursday 10.30am–12 noon', phone:'020 8863 6131'},
    {name:'Mill Hill', venue:'Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA', rule:'last', day:5, start:'13:30', end:'15:00', label:'Last Friday 1.30–3pm', phone:'07773 618712'},
    {name:"Mill Hill Men's Group", venue:'Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA', rule:'last', day:5, start:'15:30', end:'17:00', label:"Men's Group, last Friday 3.30–5pm", phone:'07773 618712'}
  ];
  function at(date, time) { const [h,m]=time.split(':').map(Number); const d=new Date(date); d.setHours(h,m,0,0); return d; }
  function nextSession(g, now=new Date()) {
    for (let offset=0; offset<370; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()+offset);
      if (d.getDay() !== g.day) continue;
      const nth = Math.ceil(d.getDate()/7);
      const last = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate() - d.getDate() < 7;
      if (g.rule==='nth' && nth !== g.nth) continue;
      if (g.rule==='last' && !last) continue;
      if (at(d,g.end) <= now) continue;
      return {...g, date:at(d,g.start), endDate:at(d,g.end)};
    }
  }
  const fmt = d => new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(d);
  const timeFmt = d => new Intl.DateTimeFormat('en-GB',{hour:'numeric',minute:'2-digit'}).format(d).replace(':00','');
  $$('[data-next-sessions]').forEach(box => {
    const limit = Number(box.dataset.nextSessions || 4);
    const sessions = groups.map(g=>nextSession(g)).filter(Boolean).sort((a,b)=>a.date-b.date).slice(0,limit);
    box.innerHTML = sessions.map(s => `<article class="session-card"><p class="when">${fmt(s.date)} · ${timeFmt(s.date)}–${timeFmt(s.endDate)}</p><h3>${s.name}</h3><p>${s.venue}</p><p>${s.label}. No appointment needed — please check before travelling on bank holidays and over Christmas.</p><p class="actions"><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(s.venue)}" target="_blank" rel="noopener noreferrer">Directions<span class="sr-only"> (opens in a new tab)</span></a><a href="tel:${s.phone.replace(/\s/g,'')}">Call ${s.phone}</a></p></article>`).join('');
  });
  // Existing day filter buttons on groups page.
  $$('[data-map-day]').forEach(btn => btn.addEventListener('click', () => {
    const day = btn.dataset.mapDay;
    const active = btn.getAttribute('aria-pressed') === 'true';
    $$('[data-map-day]').forEach(b=>b.setAttribute('aria-pressed','false'));
    btn.setAttribute('aria-pressed', String(!active));
    $$('[data-days]').forEach(item => { item.hidden = !active && !item.dataset.days.split(/\s+/).includes(day); });
  }));

  // Relationship/time pathways: fixed rules, answers stay in the page.
  const pathwayState = {};
  const pathwayCopy = {
    partner:['When your partner has died','You may be facing loneliness, practical change and the loss of the person you would normally turn to. One-to-one listening and a friendly group can both help, at your pace.',[['Talk to us','contact-us-1.html'],['Find a group','drop-in-support-groups.html'],['Listen first','listen.html']]],
    parent:['When your parent has died','Grief for a parent can bring love, relief, anger, guilt or unfinished conversations. There is no right way to feel, and support has no time limit.',[['What to expect','what-to-expect-1.html'],['Talk to us','contact-us-1.html'],['Listen first','listen.html']]],
    child:['Support for a child or young person','Children aged 5 to 17 and young people aged 18 to 25 can be supported at home, online or in school, with creative ways to express grief.',[['Children and young people','children-and-young-people.html'],['Refer a child','children-and-young-people.html#referral-form'],['Supporting children audio','listen.html#supporting-children']]],
    sibling:['When a sibling, friend or someone else close has died','Your grief matters even when other people focus on someone they see as closer. You do not have to justify needing support.',[['How we can help','how-we-can-help-you.html'],['Find a group','drop-in-support-groups.html'],['Talk to us','contact-us-1.html']]],
    supporting:['Supporting someone who is grieving','Listening without fixing, remembering dates, and offering practical help can matter more than finding perfect words.',[['Resources','resources.html'],['Training','training.html'],['Talk to us','contact-us-1.html']]],
    unsure:['You do not need the right words','Start with a short introduction, read what happens when you call, or contact us and we will help you work out the next step.',[['Listen first','listen.html'],['What to expect','what-to-expect-1.html'],['Talk to us','contact-us-1.html']]]
  };
  const timeCopy = {
    recent:'In the first days and weeks, practical help and one calm conversation may be enough. You do not have to decide everything now.',
    months:'Months later, other people may expect you to be “back to normal”. Grief does not follow that timetable.',
    year:'A year or more later, grief can still arrive sharply. Our support has no time limit.',
    anniversary:'Anniversaries, birthdays and Christmas can make absence feel newly raw. Planning gently and telling someone can help.',
    sudden:'After a sudden or traumatic death, shock and unanswered questions are common. You can talk through what happened at your pace.'
  };
  function renderPathway() {
    const box = $('[data-pathway-result]'); if (!box || !pathwayState.relationship) return;
    const [title, body, links] = pathwayCopy[pathwayState.relationship];
    box.hidden = false;
    box.innerHTML = `<h3>${title}</h3><p>${body}</p>${pathwayState.time ? `<p>${timeCopy[pathwayState.time]}</p>` : ''}<p class="result-links">${links.map(([label,href],i)=>`<a class="${i?'secondary':''}" href="${href}">${label} →</a>`).join('')}</p>`;
  }
  $$('[data-pathway-group]').forEach(group => {
    $$('button', group).forEach(btn => btn.addEventListener('click', () => {
      $$('button', group).forEach(b=>b.setAttribute('aria-pressed','false'));
      btn.setAttribute('aria-pressed','true');
      pathwayState[group.dataset.pathwayGroup] = btn.dataset.value;
      renderPathway();
    }));
  });

  // Form triage: deterministic routing only. Nothing is sent or stored.
  const triage = $('[data-triage]');
  if (triage) {
    const result = $('[data-triage-result]', triage);
    const update = () => {
      const data = new FormData(triage);
      const who = data.get('who'), urgency = data.get('urgency'), preference = data.get('preference'), language = data.get('language') || 'en';
      if (!who || !urgency || !preference) { result.hidden = true; return; }
      let title, body, links;
      if (urgency === 'danger') {
        title='Please get urgent help now'; body='Bereavement Care is not a crisis service. If someone is in immediate danger, call 999. Samaritans are free on 116 123, 24 hours. Children and young people can call Childline on 0800 1111.';
        links=[['Call 999','tel:999'],['Samaritans 116 123','tel:116123'],['Childline 0800 1111','tel:08001111']];
      } else if (who === 'child') {
        title='Children and young people route'; body='A parent, guardian, school or professional with permission can refer a child aged 5 to 17 or young person aged 18 to 25. The form asks about safe contact and language used.';
        links=[['Refer a child or young person',`children-and-young-people.html?lang=${language}#referral-form`],['Call the office','tel:02084275720'],['Listen: supporting children','listen.html#supporting-children']];
      } else if (preference === 'group') {
        title='A drop-in group may suit you'; body='Groups are friendly, free and confidential, with no appointment needed. Check the next session and venue before travelling.';
        links=[['See next group sessions','drop-in-support-groups.html#next-sessions'],['Talk to us first',`contact-us-1.html?lang=${language}`]];
      } else if (preference === 'listen') {
        title='Start by listening'; body='Short audio and transcripts explain what support feels like and what happens when you call. There is no pressure to contact us afterwards.';
        links=[['Open Listen library','listen.html'],['What to expect','what-to-expect-1.html']];
      } else if (preference === 'phone') {
        title='Talk to the office'; body='Call Monday, Wednesday or Thursday, 9am–3pm. Outside those hours, leave a message and we will call you back, usually within two working days (office open Monday, Wednesday and Thursday, 9am to 3pm), usually within two working days.';
        links=[['Call 020 8427 5720','tel:02084275720'],['What happens when you call','listen.html#what-happens-when-you-call']];
      } else {
        title='Send a message in your own time'; body='The contact form lets you say what feels safest, including safe times, voicemail safety, language used and whether a bilingual adult will help. Human support is in English; we do not provide translators.';
        links=[['Open contact form',`contact-us-1.html?lang=${language}`],['Find a group instead','drop-in-support-groups.html#next-sessions']];
      }
      result.hidden = false;
      result.innerHTML = `<h3>${title}</h3><p>${body}</p><p class="result-links">${links.map(([label,href],i)=>`<a class="${i?'secondary':''}" href="${href}">${label} →</a>`).join('')}</p><p class="privacy-note">This guide runs in your browser. Nothing you choose here is sent or stored.</p>`;
    };
    triage.addEventListener('change', update);
  }

  // Urgent help stays in the utility dialog and in-page urgent section; no persistent bottom emergency bar.

  // Personalisation without tracking: localStorage only, explicit clear.
  const prefKey = 'bcs-prototype-prefs';
  const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(prefKey) || '{}'); } catch(e) { return {}; } };
  const savePrefs = p => { try { localStorage.setItem(prefKey, JSON.stringify(p)); } catch(e) {} };
  const applyPrefs = p => {
    document.documentElement.style.fontSize = p.textSize === 'larger' ? '125%' : p.textSize === 'large' ? '112.5%' : '';
    if (p.language) { try { localStorage.setItem('bcs-language', p.language); } catch(e) {} }
  };
  let prefs = loadPrefs(); applyPrefs(prefs);
  const prefResult = document.querySelector('[data-pref-result]');
  const renderPrefs = () => {
    document.querySelectorAll('[data-pref-group]').forEach(group => {
      const key = group.dataset.prefGroup;
      group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(prefs[key] === b.dataset.value)));
    });
    if (prefResult) {
      const steps = {call:['Call the office','tel:02084275720'],form:['Send a form','contact-us-1.html'],group:['Find a group','drop-in-support-groups.html#next-sessions'],listen:['Listen first','listen.html']};
      const step = steps[prefs.nextStep];
      prefResult.innerHTML = `<h3>Saved on this device only</h3><p>Language: <strong>${prefs.language || 'not chosen'}</strong> · Text size: <strong>${prefs.textSize || 'normal'}</strong>${step ? ` · Next step: <a href="${step[1]}">${step[0]}</a>` : ''}</p><p>No account, no analytics profile, no advertising tracking.</p>`;
    }
  };
  document.querySelectorAll('[data-pref-group]').forEach(group => {
    group.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      prefs[group.dataset.prefGroup] = btn.dataset.value; savePrefs(prefs); applyPrefs(prefs); renderPrefs();
    }));
  });
  document.querySelector('[data-clear-prefs]')?.addEventListener('click', () => {
    prefs = {}; try { localStorage.removeItem(prefKey); localStorage.removeItem('bcs-language'); } catch(e) {}
    applyPrefs(prefs); renderPrefs();
  });
  renderPrefs();


  // Guided next step: real 3-tap flow. Fixed rules, no AI chat/tracking.
  // Answers are not sent. Saving is explicit and device-only.
  (() => {
    const openers = $$('[data-guided-open]');
    if (!openers.length) return;
    const labels = {
      relationship:{partner:'My partner',parent:'My parent',child:'A child or young person',sibling:'Sibling, friend or someone close',supporting:'I am supporting someone',unsure:'Not sure / prefer not to say'},
      timing:{recent:'Recent',months:'Months ago',year:'A year or more ago',anniversary:'Anniversary or Christmas',sudden:'Sudden or traumatic',unsure:'Prefer not to say'},
      need:{talk:'Talk to a person',group:'Meet others in a group',listen:'Listen or read quietly',form:'Send a message',child:'Help a child',urgent:'I need urgent help now'}
    };
    const steps = [
      {key:'relationship',title:'Who has died, or who is this for?',help:'Choose the closest fit. You can change it later.',options:[
        ['partner','My partner','Spouse, partner or the person I shared life with'],
        ['parent','My parent','Mum, dad or a parent figure'],
        ['child','A child or young person','I am looking for support for them'],
        ['sibling','Sibling, friend or someone close','Your grief matters too'],
        ['supporting','I am supporting someone','A family member, friend, pupil or colleague'],
        ['unsure','Not sure / prefer not to say','Start gently, without labels']]},
      {key:'timing',title:'When did it happen?',help:'Timing changes what may feel possible. There is no time limit on support.',options:[
        ['recent','Recent','Days or weeks ago'],
        ['months','Months ago','Other people may expect life to feel normal again'],
        ['year','A year or more ago','Grief can still arrive sharply'],
        ['anniversary','Anniversary or Christmas','A date is making absence feel raw'],
        ['sudden','Sudden or traumatic','Shock or unanswered questions'],
        ['unsure','Prefer not to say','Skip the detail']]},
      {key:'need',title:'What feels possible now?',help:'Pick one. Your next step will be personalised from all three answers.',options:[
        ['talk','Talk to a person','Phone or callback from the office'],
        ['group','Meet others in a group','Friendly drop-in, no appointment'],
        ['listen','Listen or read quietly','Audio and transcripts first'],
        ['form','Send a message','Write in your own time, safely'],
        ['child','Help a child','Referral and children’s support'],
        ['urgent','I need urgent help now','Immediate danger or crisis routes']]}
    ];
    const langNames={en:'English',ro:'Română',gu:'ગુજરાતી',pa:'ਪੰਜਾਬੀ',ta:'தமிழ்',ur:'اردو',pl:'Polski',ar:'العربية'};
    const currentLang=()=>{const q=new URLSearchParams(location.search).get('lang');let saved=null;try{saved=localStorage.getItem('bcs-language')}catch(e){}return langNames[q]?q:(langNames[saved]?saved:'en')};
    const officeOpen=()=>{try{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',hour:'numeric',hour12:false}).formatToParts(new Date());const day=parts.find(p=>p.type==='weekday').value;const hour=Number(parts.find(p=>p.type==='hour').value);return ['Mon','Wed','Thu'].includes(day)&&hour>=9&&hour<15}catch(e){return false}};
    const timingLine={recent:'In the first days and weeks, one calm step is enough — you do not have to decide everything now.',months:'Months later can feel lonely when other people expect you to be “back to normal”. Grief does not follow that timetable.',year:'A year or more later still counts. Our support has no time limit.',anniversary:'Anniversaries, birthdays and Christmas can make absence feel newly raw; planning one gentle step can help.',sudden:'After a sudden or traumatic death, shock and unanswered questions are common. You can go at your pace.',unsure:'You do not need to explain everything to deserve support.'};
    const relationshipLine={partner:'Losing a partner can mean losing the person you would normally turn to, alongside practical change.',parent:'Grief for a parent can hold love, relief, anger, guilt or unfinished conversations — all of it can belong.',child:'Children aged 5–17 and young people aged 18–25 can be supported at home, online or in school.',sibling:'When a sibling, friend or someone close dies, your grief matters even if others focus elsewhere.',supporting:'Supporting someone well often means listening without fixing and remembering the hard dates.',unsure:'You do not need the right words before asking for help.'};
    let state={},step=0,lastOpener=null;
    const dialog=document.createElement('dialog');dialog.className='guided-dialog';dialog.setAttribute('aria-labelledby','guided-title');
    dialog.innerHTML=`<div class="guided-shell"><div class="guided-head"><div><p class="eyebrow">Find my next step</p><h2 id="guided-title" tabindex="-1">Three gentle taps</h2><p>Fixed, transparent rules. No AI chat, no account, no tracking.</p></div><button class="guided-close" type="button" data-guided-close aria-label="Close guided help">×</button></div><div class="guided-body" data-guided-body aria-live="polite"></div></div>`;
    document.body.appendChild(dialog);
    const body=$('[data-guided-body]',dialog);
    const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const summary=()=>Object.keys(labels).filter(k=>state[k]).map(k=>`<button type="button" data-guided-edit="${k}" aria-label="Change ${k}: ${esc(labels[k][state[k]])}">${esc(labels[k][state[k]])} ✎</button>`).join('');
    function resultData(){
      const lang=currentLang(),open=officeOpen();
      const form=`contact-us-1.html?lang=${lang}`,childForm=`children-and-young-people.html?lang=${lang}#referral-form`;
      const langNote=lang==='en'?'':'<p><strong>Language:</strong> translated information and the form can open in '+esc(langNames[lang])+'. Our human support is in English and we do not provide translators; please ask a bilingual adult you trust to help if needed.</p>';
      if(state.need==='urgent')return{kicker:'Urgent help now',title:'Please use a crisis route now',body:'Bereavement Care is not a crisis service. If someone is in immediate danger, call 999. Samaritans are free and confidential 24 hours; Childline is for children and young people.',next:'<strong>Do this now:</strong> call 999 for immediate danger, Samaritans on 116 123, or Childline on 0800 1111.',actions:[['Call 999','tel:999','guided-primary'],['Samaritans 116 123','tel:116123','guided-secondary'],['Childline 0800 1111','tel:08001111','guided-secondary']],urgent:true};
      if(state.relationship==='child'||state.need==='child')return{kicker:'Your next step',title:'Refer a child or young person',body:relationshipLine.child+' '+timingLine[state.timing],next:'<strong>Next:</strong> a parent, guardian, school or professional with permission can use the referral form. It asks about safe contact and language used — never “preferred language”.'+langNote,actions:[['Open child referral form',childForm,'guided-primary'],['Call the office','tel:02084275720','guided-secondary'],['Listen: supporting children','listen.html#supporting-children','guided-secondary']]};
      if(state.need==='group'){
        const s=groups.map(g=>nextSession(g)).filter(Boolean).sort((a,b)=>a.date-b.date)[0];
        return{kicker:'Your next step',title:'Come to the next drop-in group',body:relationshipLine[state.relationship]+' '+timingLine[state.timing],next:s?`<strong>Nearest session:</strong> ${esc(s.name)} — ${fmt(s.date)}, ${timeFmt(s.date)}–${timeFmt(s.endDate)}<br>${esc(s.venue)}<br>No appointment needed. Please check before travelling on bank holidays and over Christmas.`:'<strong>Next:</strong> see all group sessions and venues.',actions:[['See groups and map','drop-in-support-groups.html#next-sessions','guided-primary'],['Talk to us first',form,'guided-secondary'],['Listen first','listen.html','guided-secondary']]};
      }
      if(state.need==='listen'){
        const audio=state.timing==='anniversary'?['Getting through Christmas','listen.html#getting-through-christmas']:state.relationship==='supporting'?['Supporting children','listen.html#supporting-children']:state.timing==='recent'?['What happens when you call','listen.html#what-happens-when-you-call']:['A gentle introduction','listen.html#introduction'];
        return{kicker:'Your next step',title:'Listen first, in private',body:relationshipLine[state.relationship]+' '+timingLine[state.timing],next:`<strong>Start with:</strong> “${audio[0]}” — short audio with a transcript, and no pressure to contact us afterwards.`,actions:[['Play: '+audio[0],audio[1],'guided-primary'],['Open Listen library','listen.html','guided-secondary'],['Send a message instead',form,'guided-secondary']]};
      }
      if(state.need==='form')return{kicker:'Your next step',title:'Send a message in your own time',body:relationshipLine[state.relationship]+' '+timingLine[state.timing],next:'<strong>Next:</strong> the contact form lets you choose safest contact, safe times and voicemail safety. We usually reply within two working days (office Monday, Wednesday and Thursday, 9am–3pm).'+langNote,actions:[['Open contact form',form,'guided-primary'],['Call instead','tel:02084275720','guided-secondary'],['Find a group','drop-in-support-groups.html#next-sessions','guided-secondary']]};
      if(state.relationship==='supporting')return{kicker:'Your next step',title:'Talk it through, or use practical resources',body:relationshipLine.supporting+' '+timingLine[state.timing],next:open?'<strong>The office is open now</strong> (Monday, Wednesday and Thursday, 9am–3pm). Call 020 8427 5720, or send a message if writing feels easier.':'<strong>The office is closed just now.</strong> Send a message and we will usually reply within two working days, or browse resources meanwhile.',actions:[['Call 020 8427 5720','tel:02084275720','guided-primary'],['Send a message',form,'guided-secondary'],['Resources for supporters','resources.html','guided-secondary']]};
      return{kicker:'Your next step',title:open?'Talk to a person today':'Request a callback',body:relationshipLine[state.relationship]+' '+timingLine[state.timing],next:open?'<strong>The office is open now</strong> (Monday, Wednesday and Thursday, 9am–3pm). Call 020 8427 5720 for free, confidential support with no time limit.':'<strong>The office is closed just now.</strong> Call and leave a message, or send the form — we usually reply within two working days (office Monday, Wednesday and Thursday, 9am–3pm).'+langNote,actions:[['Call 020 8427 5720','tel:02084275720','guided-primary'],['Send a message',form,'guided-secondary'],['Hear what happens when you call','listen.html#what-happens-when-you-call','guided-secondary']]};
    }
    function render(){
      if(step<3){
        const s=steps[step];
        body.innerHTML=`<div class="guided-progress"><span>Tap ${step+1} of 3</span><span class="guided-track" aria-hidden="true"><i style="width:${(step+1)/3*100}%"></i></span></div>${summary()?`<div class="guided-summary" aria-label="Your choices so far">${summary()}</div>`:''}<h3 class="guided-question" tabindex="-1">${s.title}</h3><p class="guided-help">${s.help}</p><div class="guided-options">${s.options.map(([v,t,d])=>`<button class="guided-option ${v==='urgent'?'urgent':''}" type="button" data-guided-value="${v}" aria-pressed="${state[s.key]===v}"><strong>${t}</strong><small>${d}</small></button>`).join('')}</div><div class="guided-nav">${step?'<button class="guided-back" type="button" data-guided-back>← Back</button>':'<span></span>'}<button class="guided-skip" type="button" data-guided-skip>Prefer not to say</button></div><p class="guided-privacy">Your answers stay in this page unless you choose “Save on this device” at the end. Nothing is sent or tracked.</p>`;
        $('.guided-question',body)?.focus({preventScroll:true});
      }else{
        const r=resultData();
        body.innerHTML=`<div class="guided-progress"><span>Your personalised next step</span><span class="guided-track" aria-hidden="true"><i style="width:100%"></i></span></div><div class="guided-summary" aria-label="Your choices">${summary()}</div><section class="guided-result"><p class="kicker">${r.kicker}</p><h3 tabindex="-1">${r.title}</h3><p>${r.body}</p><div class="${r.urgent?'guided-urgent-note':'guided-next'}">${r.next}</div><div class="guided-actions">${r.actions.map(([t,h,c])=>`<a class="${c}" href="${h}">${t} →</a>`).join('')}<button class="guided-save" type="button" data-guided-save>Save on this device</button></div><p class="guided-privacy" data-guided-save-note>Device-only if you save: no account, no analytics profile, no advertising tracking. You can change answers above or clear the saved step on the homepage.</p></section><div class="guided-nav"><button class="guided-back" type="button" data-guided-back>← Change last answer</button><button class="guided-skip" type="button" data-guided-restart>Start again</button></div>`;
        $('.guided-result h3',body)?.focus({preventScroll:true});
      }
      $$('[data-guided-value]',body).forEach(b=>b.addEventListener('click',()=>{state[steps[step].key]=b.dataset.guidedValue;step++;render()}));
      $('[data-guided-back]',body)?.addEventListener('click',()=>{step=Math.max(0,step-1);render()});
      $('[data-guided-skip]',body)?.addEventListener('click',()=>{state[steps[step].key]='unsure';step++;render()});
      $('[data-guided-restart]',body)?.addEventListener('click',()=>{state={};step=0;render()});
      $$('[data-guided-edit]',body).forEach(b=>b.addEventListener('click',()=>{step=steps.findIndex(s=>s.key===b.dataset.guidedEdit);render()}));
      $('[data-guided-save]',body)?.addEventListener('click',()=>{
        const r=resultData();const primary=r.actions[0];
        try{localStorage.setItem('bcs-guided-next-step',JSON.stringify({state,title:r.title,label:primary[0],href:primary[1],savedAt:new Date().toISOString()}));const planSteps=r.actions.map((a,i)=>({id:'guided-'+i,text:a[0],href:a[1],done:false}));if(state.timing==='recent'||state.timing==='sudden')planSteps.push({id:'guided-checklist',text:'Open the practical checklist for first-days tasks',href:'practical-checklist.html',done:false});localStorage.setItem('bcs-my-plan',JSON.stringify({title:r.title,steps:planSteps,savedAt:new Date().toISOString()}))}catch(e){}
        const note=$('[data-guided-save-note]',body);if(note)note.textContent='Saved on this device only, as My plan. It will appear under the homepage hero so you can resume, tick steps off, print, share, change or clear it.';
        renderResume();
      });
    }
    function renderResume(){
      const box=$('[data-guided-resume]');if(!box)return;
      let saved=null;try{saved=JSON.parse(localStorage.getItem('bcs-guided-next-step')||'null')}catch(e){}
      if(!saved){box.innerHTML='';return}
      box.innerHTML=`<div class="guided-resume"><span><strong>Saved next step:</strong> ${esc(saved.title)}</span><a href="my-plan.html">Open My plan →</a><a href="${esc(saved.href)}">${esc(saved.label)} →</a><button type="button" data-guided-open>Change</button><button type="button" data-guided-clear>Clear</button></div>`;
      $('[data-guided-open]',box)?.addEventListener('click',e=>open(e.currentTarget));
      $('[data-guided-clear]',box)?.addEventListener('click',()=>{try{localStorage.removeItem('bcs-guided-next-step')}catch(e){}renderResume()});
    }
    function open(opener){
      lastOpener=opener||document.activeElement;
      let saved=null;try{saved=JSON.parse(localStorage.getItem('bcs-guided-next-step')||'null')}catch(e){}
      if(saved?.state&&!Object.keys(state).length){state={...saved.state};step=3}else if(step>3){step=0}
      render();
      if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal()}else{dialog.setAttribute('open','')}
      $('#guided-title',dialog)?.focus({preventScroll:true});
    }
    openers.forEach(el=>el.addEventListener('click',e=>{e.preventDefault();open(el)}));
    $('[data-guided-close]',dialog)?.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>lastOpener?.focus?.({preventScroll:true}));
    renderResume();
  })();

})();
