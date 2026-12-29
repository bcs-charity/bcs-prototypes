(() => {
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];

  // Language-first: suggest from browser, remember only explicit choice. No tracking, no auto-redirect.
  const langs = {ro:'Română',gu:'ગુજરાતી',pa:'ਪੰਜਾਬੀ',ta:'தமிழ்',ur:'اردو',pl:'Polski',ar:'العربية'};
  const langNames = {ro:'Romanian',gu:'Gujarati',pa:'Punjabi',ta:'Tamil',ur:'Urdu',pl:'Polish',ar:'Arabic'};
  // Progressive disclosure (curated from Deft better-layout): one clear control,
  // secondary language choices behind it, no sideways scrolling on mobile.
  $$('.lang-strip').forEach(strip => {
    const links = $$('a', strip);
    if (!links.length || strip.querySelector('.lang-selector')) return;
    const label = document.createElement('span');
    label.className = 'lang-strip-label';
    label.textContent = 'Information in your language';
    const details = document.createElement('details');
    details.className = 'lang-selector';
    const summary = document.createElement('summary');
    summary.innerHTML = 'Choose language <span class="lang-chevron" aria-hidden="true">▾</span>';
    const panel = document.createElement('div');
    panel.className = 'lang-panel';
    panel.innerHTML = '<p><strong>Our human support is in English and we do not provide translators.</strong> Please ask a bilingual adult you trust to help if needed.</p>';
    const options = document.createElement('div');
    options.className = 'lang-options';
    links.forEach(a => {
      const code = (a.getAttribute('href') || '').split('#')[1];
      if (code && langs[code]) {
        a.dataset.languageChoice = code;
        a.setAttribute('hreflang', code);
        a.innerHTML = `<span lang="${code}">${langs[code]}</span><small>${langNames[code]}</small>`;
      }
      options.appendChild(a);
    });
    panel.appendChild(options);
    details.append(summary, panel);
    strip.replaceChildren(label, details);
    details.addEventListener('toggle', () => {
      if (!details.open) return;
      const close = event => {
        if (!details.contains(event.target)) { details.open = false; document.removeEventListener('click', close); }
      };
      document.addEventListener('click', close);
    });
    details.addEventListener('keydown', event => {
      if (event.key === 'Escape' && details.open) { details.open = false; summary.focus(); }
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
        `<a href="../improved-react/languages.html#${code}" hreflang="${code}">Open ${langs[code]} information</a> · ` +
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

})();
