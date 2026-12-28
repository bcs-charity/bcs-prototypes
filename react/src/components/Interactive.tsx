import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../content';
import type { FormConfig } from '../content/types';
import { publishedForm } from '../lib/cms-store';

export function SimulatedForm({ form: sourceForm, homepage = false }: { form: FormConfig; homepage?: boolean }) {
  const [form, setForm] = useState(sourceForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const introHtml = (form.introHtml || '').replace(/<p[^>]*class="[^"]*sim-demo-note[^"]*"[^>]*>[\s\S]*?<\/p>/gi, '').trim();
  const summaryRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setForm(publishedForm(sourceForm)); }, [sourceForm]);

  if ((form.mode === 'google-form-embed' || form.mode === 'google-form-link') && form.googleFormUrl) {
    const label = form.googleFormLabel || `${form.id.charAt(0).toUpperCase()}${form.id.slice(1)} form`;
    const embedUrl = `${form.googleFormUrl}${form.googleFormUrl.includes('?') ? '&' : '?'}embedded=true`;
    if (homepage) return (<div className="bc-home-contact-button"><p>You do not need to sign in. Just fill in the short form and press Submit.</p><p><a className="button" href="contact-us-1.html">Send us a message</a></p></div>);
    return (
      <div className="simulated-form google-form-embed" data-google-form={form.id} aria-describedby={`${form.id}-demo-note`}>
        <p className="demo-note" id={`${form.id}-demo-note`}><strong>Demonstration/checking version:</strong> this charity Google Form is connected for checking, but signed-out access and notification arrival have not yet been confirmed. Please do not rely on it for urgent or time-sensitive messages; call <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a> or email <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>. Your answers are sent only when you press Submit in the Google Form and see its confirmation.</p>
        {introHtml && <div className="form-intro" dangerouslySetInnerHTML={{ __html: introHtml }} />}
        {form.mode === 'google-form-embed' && (
          <iframe className="google-form-frame" title={label} src={embedUrl} loading="lazy" />
        )}
        <div className="bc-form-logo"><img src="bcs-live-logo.png" alt="Bereavement Care and Support" width="343" height="150" loading="lazy" decoding="async" /></div>
        <p className="google-form-fallback">If the form does not load, or you prefer a separate page, <a href={form.googleFormUrl} target="_blank" rel="noopener noreferrer">open the {label.toLowerCase()} in a new tab<span className="sr-only"> (opens in a new tab)</span></a>.</p>
        {form.closingHtml && <div className="form-closing" dangerouslySetInnerHTML={{ __html: form.closingHtml }} />}
      </div>
    );
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Record<string, string> = {};
    for (const field of form.fields) {
      const value = data.get(field.name);
      if (field.required && (!value || String(value).trim() === '')) next[field.name] = `${field.label.replace(/\*$/, '')} is required.`;
      if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) next[field.name] = 'Enter an email address in the format name@example.org.';
    }
    setErrors(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    event.currentTarget.reset();
    setDone(true);
  };

  if (done) return (
    <div className="form-success" role="status" tabIndex={-1} ref={(node) => { summaryRef.current = node; node?.focus(); }}>
      <h3>Demonstration complete — nothing was sent</h3>
      <p>This prototype form does not send anything yet. To reach Bereavement Care now, call <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a> or email <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>.</p>
      <button className="button button-secondary" type="button" onClick={() => setDone(false)}>Show the form again</button>
    </div>
  );

  return (
    <form className="simulated-form" noValidate onSubmit={submit} aria-describedby={`${form.id}-demo-note`}>
      <p className="demo-note" id={`${form.id}-demo-note`}><strong>Demonstration version:</strong> this form does not send anything yet. To reach us now, call <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a> or email <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>.</p>
      {Object.keys(errors).length > 0 && (
        <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <h3>There is a problem</h3>
          <ul>{Object.entries(errors).map(([name, message]) => <li key={name}><a href={`#${form.id}-${name}`}>{message}</a></li>)}</ul>
        </div>
      )}
      {introHtml && <div className="form-intro" dangerouslySetInnerHTML={{ __html: introHtml }} />}
      {form.fields.map((field) => {
        const id = `${form.id}-${field.name}`;
        const error = errors[field.name];
        if (field.type === 'radio') return (
          <fieldset className="field fieldset" key={field.name} aria-describedby={error ? `${id}-error` : undefined}>
            <legend>{field.label}{field.required ? <span aria-hidden="true"> *</span> : null}</legend>
            <div className="choice-grid">
              {field.options?.map((option, index) => (
                <label className="choice" key={option.value}>
                  <input id={index === 0 ? id : undefined} type="radio" name={field.name} value={option.value} required={field.required} aria-invalid={!!error} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
          </fieldset>
        );
        if (field.type === 'checkbox') return (
          <div className="field" key={field.name}>
            <label className="choice choice-wide">
              <input id={id} type="checkbox" name={field.name} value={field.options?.[0]?.value || 'yes'} required={field.required} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
              <span>{field.label}{field.required ? ' *' : ''}</span>
            </label>
            {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
          </div>
        );
        return (
          <div className="field" key={field.name}>
            <label htmlFor={id}>{field.label}{field.required ? <span aria-hidden="true"> *</span> : null}</label>
            {field.placeholder && <p className="field-hint" id={`${id}-hint`}>{field.placeholder}</p>}
            {field.type === 'textarea' ? (
              <textarea id={id} name={field.name} rows={field.rows || 5} required={field.required} aria-invalid={!!error} aria-describedby={[field.placeholder ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined} />
            ) : field.type === 'select' ? (
              <select id={id} name={field.name} required={field.required} aria-invalid={!!error} defaultValue="">
                <option value="" disabled>Choose an option</option>
                {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input id={id} name={field.name} type={field.type} required={field.required} autoComplete={field.autocomplete} inputMode={field.type === 'tel' ? 'tel' : field.name.toLowerCase().includes('age') ? 'numeric' : undefined} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
            )}
            {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
          </div>
        );
      })}
      {form.closingHtml && <div className="form-closing" dangerouslySetInnerHTML={{ __html: form.closingHtml }} />}
      <button className="button button-primary form-submit" type="submit">{form.submitLabel}</button>
    </form>
  );
}

export function SearchExperience() {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<typeof content.searchIndex>([]);
  useEffect(() => { setQuery(new URLSearchParams(window.location.search).get('q') || ''); import('../content/search.json').then((m) => setIndex(m.default as typeof content.searchIndex)); }, []);
  const results = useMemo(() => {
    const synonyms: Record<string, string[]> = {
      lonely: ['loneliness', 'alone', 'support'], alone: ['loneliness', 'support'],
      cremation: ['funeral'], funeral: ['cremation', 'practical'],
      child: ['children', 'young'], children: ['child', 'young'], kid: ['children'], kids: ['children'],
      group: ['groups', 'drop-in'], groups: ['group', 'drop-in'],
      bereavement: ['grief', 'grieving'], grief: ['bereavement', 'grieving'], grieving: ['grief', 'bereavement'],
      donate: ['donation', 'support us'], donation: ['donate'], volunteer: ['volunteering', 'join'],
      training: ['course', 'professionals'], christmas: ['seasonal', 'holiday'],
    };
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
      .flatMap((term) => [term, ...(synonyms[term] || [])]);
    if (!terms.length) return [];
    return index
      .map((item) => ({ item, score: terms.reduce((score, term) => score + (item.title.toLowerCase().includes(term) ? 5 : 0) + (item.text.toLowerCase().includes(term) ? 1 : 0), 0) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  }, [query, index]);
  return (
    <section className="search-experience" aria-labelledby="search-title">
      <p className="eyebrow">Search</p>
      <h1 id="search-title">Search our website</h1>
      <p className="lede">Type a word or phrase to find support, groups, training and more.</p>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="site-search">Search our website</label>
        <div className="search-row">
          <input id="site-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="For example: children, groups, training" />
          <button className="button button-primary" type="submit">Search</button>
        </div>
      </form>
      <p className="popular-searches">Popular: {['Children','Christmas','Training','Volunteer','Donate','Drop in groups'].map((term) => <button key={term} type="button" onClick={() => setQuery(term)}>{term}</button>)}</p>
      <div aria-live="polite">
        {query && <h2>{results.length ? `${results.length} result${results.length === 1 ? '' : 's'} for “${query}”` : `No results for “${query}”`}</h2>}
        <div className="search-results">
          {results.map(({ item }) => (
            <article className="result-card" key={item.slug}>
              <h3><a href={item.file}>{item.title}</a></h3>
              <p>{item.description || item.text.slice(0, 220)}…</p>
            </article>
          ))}
        </div>
        {query && !results.length && <p>Try a shorter word, use <a href="what-to-expect-1.html">Get help in 3 taps</a>, <a href="contact-us-1.html">contact us</a>, or call us on <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a> and we will help you find the right page.</p>}
      </div>
    </section>
  );
}

const groups = [
  { area: 'Mill Hill', venue: 'Hartley Hall', postcode: 'NW7 2JA', phone: '07773 618712', days: ['Monday','Friday'], patterns: [['Monday','Second Monday of the month, 6.30 to 8pm'],['Friday','Last Friday of the month, 1.30 to 3pm'],['Friday',"Mill Hill Men's Group, last Friday of the month, 3.30 to 5pm"]] },
  { area: 'Northwood', venue: 'Holy Trinity Church', postcode: 'HA6 2RP', phone: '01923 822990', days: ['Tuesday'], patterns: [['Tuesday','Third Tuesday of the month, 10am to 12 noon']] },
  { area: 'Hillingdon', venue: 'Hillingdon Park Baptist Church', postcode: 'UB10 9LS', phone: '07503 772428', days: ['Monday'], patterns: [['Monday','First Monday of the month, 10 to 11.30am']] },
  { area: 'Ickenham', venue: 'St Giles Church', postcode: 'UB10 8LE', phone: '01895 622971', days: ['Monday'], patterns: [['Monday','Third Monday of the month, 2 to 3.30pm']] },
  { area: 'Uxbridge Footprints', venue: "St Margaret's Church", postcode: 'UB8 1AB', phone: '01895 258766', days: ['Monday'], patterns: [['Monday','Every Monday, 10.30 to 11.30am']] },
  { area: 'Wealdstone', venue: 'Holy Trinity Church', postcode: 'HA3 5QX', phone: '020 8863 6131', days: ['Thursday'], patterns: [['Thursday','Every Thursday, 10.30am to 12 noon']] },
];

export function useContentEnhancements(ref: React.RefObject<HTMLElement | null>, contentKey = '') {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const cleanups: Array<() => void> = [];
    const on = (el: Element, event: string, handler: EventListener) => {
      el.addEventListener(event, handler);
      cleanups.push(() => el.removeEventListener(event, handler));
    };

    root.querySelectorAll<HTMLElement>('[data-wizard]').forEach((wizard) => {
      const steps = [1,2,3].map((n) => wizard.querySelector<HTMLElement>(`[data-wiz-step="${n}"]`));
      const chosen: string[] = [];
      let current = 1;
      const show = (step: number, focus = false) => {
        current = step;
        steps.forEach((el, index) => { if (el) el.hidden = index + 1 !== step; });
        const label = wizard.querySelector('[data-wiz-step-label]');
        if (label) label.textContent = step === 3 ? 'Your next step' : `Step ${step} of 3`;
        const bar = wizard.querySelector<HTMLElement>('[data-wiz-bar]');
        wizard.querySelector('[data-wiz-track]')?.setAttribute('aria-valuenow', String(step));
        if (bar) bar.style.width = `${step * 33.333}%`;
        if (step === 2) {
          const groupEls = [...wizard.querySelectorAll<HTMLElement>('[data-wiz-group]')];
          if (groupEls.some((el) => el.dataset.wizGroup === chosen[0])) groupEls.forEach((el) => { el.hidden = el.dataset.wizGroup !== chosen[0]; });
        }
        if (step === 3) {
          const outcomes = [...wizard.querySelectorAll<HTMLElement>('[data-wiz-outcome]')];
          const keys = [chosen.join('|'), chosen.join('-'), chosen[1], chosen[0], 'default'];
          const picked = keys.map((key) => outcomes.find((el) => el.dataset.wizOutcome === key)).find(Boolean) || outcomes[0];
          outcomes.forEach((el) => { el.hidden = el !== picked; });
          // Cross-links to the other two routes + consistent call line,
          // added once per outcome. Only for the help wizard's route keys.
          const routes: Record<string, [string, string]> = {
            talk: ['Talk to someone, one to one', 'contact-us-1.html'],
            group: ['Come to a drop-in group', 'drop-in-support-groups.html'],
            child: ['Help for a child or young person', 'children-and-young-people.html'],
          };
          if (picked && routes[chosen[1]] && !picked.querySelector('.wizard-crosslinks')) {
            const nav = document.createElement('nav');
            nav.className = 'wizard-crosslinks';
            nav.setAttribute('aria-label', 'Other ways to get help');
            const others = Object.entries(routes).filter(([key]) => key !== chosen[1]);
            nav.innerHTML = `<p>Or, if this is not quite right:</p><ul>${others.map(([, [label, href]]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul><p>You can also just call us on <a href="tel:02084275720">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm. Outside those hours, leave a message and someone will call you back.</p>`;
            picked.append(nav);
          }
          if (routes[chosen[1]] && chosen[0]) {
            const url = new URL(window.location.href);
            url.searchParams.set('for', chosen[0]);
            url.searchParams.set('need', chosen[1]);
            window.history.replaceState(null, '', url);
          }
        }
        if (focus) steps[step - 1]?.querySelector<HTMLElement>('h2,h3,button')?.focus();
      };
      wizard.querySelectorAll<HTMLButtonElement>('[data-wiz-choice]').forEach((button) => on(button, 'click', () => {
        const stepEl = button.closest<HTMLElement>('[data-wiz-step]');
        const step = Number(stepEl?.dataset.wizStep || current);
        chosen[step - 1] = button.dataset.wizChoice || '';
        stepEl?.querySelectorAll('[data-wiz-choice]').forEach((el) => el.removeAttribute('aria-current'));
        button.setAttribute('aria-current', 'true');
        show(Math.min(step + 1, 3), true);
      }));
      const back = wizard.querySelector('[data-wiz-back]');
      if (back) on(back, 'click', () => show(Math.max(current - 1, 1), true));
      const again = wizard.querySelector('[data-wiz-again]');
      if (again) on(again, 'click', () => { chosen.length = 0; show(1, true); });
      // Deep link: ?for=grieving&need=talk opens straight at the result.
      const params = new URLSearchParams(window.location.search);
      const deepFor = params.get('for') || '';
      const deepNeed = params.get('need') || '';
      const validFor = ['grieving', 'supporting', 'professional'];
      const validNeed = ['talk', 'group', 'child'];
      if (validFor.includes(deepFor) && validNeed.includes(deepNeed)
        && wizard.querySelector(`[data-wiz-outcome="${deepFor}-${deepNeed}"]`)) {
        chosen[0] = deepFor; chosen[1] = deepNeed;
        show(3);
      } else {
        show(1);
      }
    });

    const finder = root.querySelector<HTMLElement>('[data-finder]');
    if (finder) {
      let chosenDay = '';
      const showStep = (step: number) => {
        [1,2,3].forEach((n) => {
          const view = finder.querySelector<HTMLElement>(`[data-view="${n}"]`);
          if (view) view.hidden = n !== step;
          const indicator = finder.querySelector<HTMLElement>(`[data-step-ind="${n}"]`);
          if (indicator) indicator.className = n < step ? 'done' : n === step ? 'current' : '';
        });
        finder.querySelector<HTMLElement>(`[data-view="${step}"] h2, [data-view="${step}"] h3`)?.focus();
      };
      const card = (group: typeof groups[number], full: boolean) => {
        const article = document.createElement('article');
        article.className = 'group-card';
        const patterns = full || !chosenDay || chosenDay === 'Any day' ? group.patterns : group.patterns.filter(([day]) => day === chosenDay);
        article.innerHTML = `<h3></h3><p class="venue"></p><ul>${patterns.map(([day, text]) => `<li><strong>${day}:</strong> ${text}</li>`).join('')}</ul>`;
        article.querySelector('h3')!.textContent = group.area;
        article.querySelector('.venue')!.textContent = `${group.venue}, ${group.postcode}`;
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        actions.innerHTML = `<a class="button button-secondary" href="tel:${group.phone.replace(/\s/g, '')}">Call ${group.phone}</a><a class="button button-secondary" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${group.venue}, ${group.area}, ${group.postcode}`)}">Directions ↗<span class="sr-only"> (opens in a new tab)</span></a>`;
        article.append(actions);
        if (!full) {
          const view = document.createElement('button');
          view.className = 'button button-primary'; view.type = 'button'; view.textContent = 'See this group in full';
          view.addEventListener('click', () => {
            const detail = finder.querySelector<HTMLElement>('[data-detail]');
            if (detail) { detail.innerHTML = ''; detail.append(card(group, true)); }
            showStep(3);
          });
          article.append(view);
        }
        return article;
      };
      const dayList = finder.querySelector<HTMLElement>('[data-day-list]');
      if (dayList) {
        dayList.innerHTML = '';
        ['Monday','Tuesday','Thursday','Friday','Any day'].forEach((day) => {
          const button = document.createElement('button');
          button.type = 'button'; button.className = 'day-choice'; button.textContent = day;
          button.addEventListener('click', () => {
            chosenDay = day;
            const list = finder.querySelector<HTMLElement>('[data-group-list]');
            if (list) {
              list.innerHTML = '';
              groups.filter((group) => day === 'Any day' || group.days.includes(day)).forEach((group) => list.append(card(group, false)));
            }
            showStep(2);
          });
          dayList.append(button);
        });
      }
      finder.querySelectorAll('[data-back]').forEach((button) => on(button, 'click', () => showStep(Number((button as HTMLElement).dataset.back || 1))));
      finder.querySelectorAll('[data-again]').forEach((button) => on(button, 'click', () => showStep(1)));
      showStep(1);
    }

    root.querySelectorAll<HTMLAnchorElement>('a[data-player]').forEach((link) => on(link, 'click', (event) => {
      event.preventDefault();
      const localAudio = link.dataset.audioLocal;
      if (localAudio) {
        const holder = document.createElement('div');
        holder.className = 'player-embed audio-player';
        const title = link.dataset.title || link.textContent?.trim() || 'Audio';
        const label = document.createElement('p');
        label.textContent = title;
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.preload = 'none';
        audio.src = localAudio;
        audio.setAttribute('aria-label', title);
        holder.append(label, audio);
        link.replaceWith(holder);
        audio.focus();
        return;
      }
      const holder = document.createElement('div');
      holder.className = 'player-embed';
      const title = link.dataset.title || link.textContent?.trim() || 'Media player';
      holder.innerHTML = `<p class="player-status" role="status">Loading ${title}… If it stays black, use the fallback link below.</p><iframe title="" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p><a target="_blank" rel="noopener noreferrer">Open in Google Drive ↗<span class="sr-only"> (opens in a new tab)</span></a></p>`;
      const iframe = holder.querySelector('iframe')!;
      iframe.title = title;
      iframe.src = link.href;
      holder.querySelector('a')!.href = link.href.replace('/preview', '/view');
      iframe.addEventListener('load', () => { holder.querySelector('.player-status')!.textContent = `${title} loaded. Select play in the player.`; });
      link.replaceWith(holder);
      holder.querySelector('iframe')?.focus();
    }));

    root.querySelectorAll<HTMLButtonElement>('[data-toggle-form]').forEach((button) => on(button, 'click', () => {
      const target = document.getElementById(button.dataset.toggleForm || '');
      if (!target) return;
      const opening = target.hidden;
      target.hidden = !opening;
      button.setAttribute('aria-expanded', String(opening));
      if (opening) target.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    }));

    // Drop-in group map: day chips filter the venue list, the click-to-load
    // embed and the external link together. Google Maps cannot show six
    // arbitrary pins from one search URL, so multi-venue states honestly
    // open a route visiting those venues (origin + waypoints + destination).
    root.querySelectorAll<HTMLElement>('[data-group-map]').forEach((mapRoot) => {
      // CMS sanitiser strips <button> from stored HTML, so the published
      // document can arrive with an empty chip container. Recreate the
      // trusted day filters here rather than relying on stored markup.
      const chips = mapRoot.querySelector<HTMLElement>('.bc-map-chips');
      if (chips && !chips.querySelector('[data-map-day]')) {
        chips.innerHTML = '';
        [['all', 'All days'], ['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Thu', 'Thursday'], ['Fri', 'Friday']].forEach(([day, label], index) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.dataset.mapDay = day;
          chip.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');
          chip.textContent = label;
          chips.append(chip);
        });
      }
      const items = Array.from(mapRoot.querySelectorAll<HTMLElement>('[data-days]'));
      const embed = mapRoot.querySelector<HTMLElement>('[data-map-embed]');
      const allLink = mapRoot.querySelector<HTMLAnchorElement>('[data-map-all-link]');
      if (!embed || !items.length) return;
      let button = embed.querySelector<HTMLButtonElement>('button');
      if (!button && !embed.querySelector('iframe')) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'bcs-map-btn';
        embed.append(button);
      }
      const venueOf = (li: HTMLElement) => ({
        name: (li.querySelector('h3')?.textContent || '').replace(/^\s*\d+\s*/, '').trim(),
        query: li.dataset.mapQuery || (li.querySelector('h3')?.textContent || '').trim(),
      });
      const embedSrc = (venues: ReturnType<typeof venueOf>[]) => venues.length === 1
        ? 'https://www.google.com/maps?q=' + encodeURIComponent(venues[0].query) + '&output=embed'
        : 'https://www.google.com/maps?saddr=' + encodeURIComponent(venues[0].query) +
          '&daddr=' + venues.slice(1).map((v) => encodeURIComponent(v.query)).join('+to:') + '&output=embed';
      const mapsLink = (venues: ReturnType<typeof venueOf>[]) => venues.length === 1
        ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venues[0].query)
        : 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(venues[0].query) +
          '&destination=' + encodeURIComponent(venues[venues.length - 1].query) +
          '&waypoints=' + venues.slice(1, -1).map((v) => encodeURIComponent(v.query)).join('%7C');
      const apply = (day: string, dayName: string) => {
        const venues: ReturnType<typeof venueOf>[] = [];
        items.forEach((li) => {
          const show = day === 'all' || (li.dataset.days || '').split(' ').includes(day);
          li.hidden = !show;
          if (show) venues.push(venueOf(li));
        });
        if (!venues.length) return;
        const what = day === 'all'
          ? `route visiting all ${venues.length} drop-in venues`
          : `${dayName} groups (${venues.length} ${venues.length === 1 ? 'venue' : 'venues'})`;
        embed.dataset.mapSrc = embedSrc(venues);
        embed.dataset.mapTitle = `Map: ${what}`;
        const frame = embed.querySelector('iframe');
        if (frame) { frame.src = embedSrc(venues); frame.title = `Map: ${what}`; }
        if (button && embed.contains(button)) button.textContent = `Show map: ${what}`;
        if (allLink) {
          allLink.href = mapsLink(venues);
          const label = venues.length === 1
            ? `Open ${venues[0].name} in Google Maps`
            : `Open route visiting ${day === 'all' ? 'all' : 'these'} ${venues.length} venues in Google Maps`;
          const sr = allLink.querySelector('.sr-only');
          allLink.textContent = label;
          if (sr) allLink.append(sr);
        }
      };
      if (button) on(button, 'click', () => {
        const src = embed.dataset.mapSrc;
        if (!src) return;
        embed.innerHTML = `<iframe title="${embed.dataset.mapTitle || 'Map of drop-in group venues'}" loading="lazy" allowfullscreen src="${src}"></iframe>`;
      });
      mapRoot.querySelectorAll<HTMLButtonElement>('[data-map-day]').forEach((chip) => {
        on(chip, 'click', () => {
          mapRoot.querySelectorAll('[data-map-day]').forEach((b) => b.setAttribute('aria-pressed', b === chip ? 'true' : 'false'));
          apply(chip.dataset.mapDay || 'all', chip.textContent?.trim() || '');
        });
      });
      apply('all', 'All days');
    });

    // Any other click-to-load map embed outside the group map.
    root.querySelectorAll<HTMLElement>('[data-map-embed]').forEach((box) => {
      if (box.closest('[data-group-map]')) return;
      const button = box.querySelector('button');
      if (!button) return;
      on(button, 'click', () => {
        const src = box.dataset.mapSrc;
        if (!src) return;
        box.innerHTML = `<iframe title="Map of drop-in group venues" loading="lazy" src="${src}"></iframe>`;
      });
    });

    const track = root.querySelector<HTMLElement>('#bc45-track');
    if (track && !track.children.length) {
      const script = document.createElement('script');
      script.src = 'assets/conf45-images.js';
      script.onload = () => {
        const images = (window as unknown as { BC45_IMAGES?: string[] }).BC45_IMAGES || [];
        images.forEach((src, index) => {
          const figure = document.createElement('figure');
          figure.className = 'bc45-slide';
          const img = document.createElement('img');
          img.src = src; img.alt = `45th Annual Conference photograph ${index + 1} of ${images.length}`; img.loading = index < 2 ? 'eager' : 'lazy';
          figure.append(img); track.append(figure);
        });
        const counter = root.querySelector('#bc45-counter');
        const update = () => { const i = Math.min(images.length - 1, Math.max(0, Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)))); if (counter) counter.textContent = `${String(i + 1).padStart(2, '0')}/${String(images.length).padStart(2, '0')}`; };
        track.addEventListener('scroll', () => requestAnimationFrame(update));
        root.querySelector('#bc45-prev')?.addEventListener('click', () => { track.scrollLeft -= track.clientWidth; update(); });
        root.querySelector('#bc45-next')?.addEventListener('click', () => { track.scrollLeft += track.clientWidth; update(); });
        update();
      };
      document.head.append(script);
      cleanups.push(() => script.remove());
    }
    const today = new Date(); today.setHours(0,0,0,0);
    let hasFuture = false;
    root.querySelectorAll<HTMLElement>('.bccard[data-end]').forEach((card) => {
      const future = new Date(`${card.dataset.end}T23:59:59`) >= today;
      card.hidden = !future;
      if (future) hasFuture = true;
    });
    const soon = root.querySelector<HTMLElement>('#new-events-soon');
    if (soon) soon.hidden = hasFuture;

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [ref, contentKey]);
}
