import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../content';
import type { FormConfig, FormField } from '../content/types';
import {
  buildNativeFormPayload,
  configuredNativeFormsEndpoint,
  nativeFieldMaxLength,
  nativeFormLabel,
  nativeOptionLabel,
  submitNativeForm,
  languageShellFields,
  validateNativeFormValues,
} from '../lib/native-forms';
import { FIELD_LABEL_KEYS, LANGUAGE_CODES, LANGUAGE_NAMES, OPTION_LABEL_KEYS, languageDir, rememberLanguage, resolveLanguage, shellText, type LanguageCode } from '../lib/language-shell';

type Status = 'idle' | 'submitting' | 'success' | 'failure';

function stripDemoNote(html?: string): string {
  return (html || '')
    .replace(/<p[^>]*class="[^"]*sim-demo-note[^"]*"[^>]*>[\s\S]*?<\/p>/gi, '')
    .trim();
}

function displaySubmitLabel(label: string): string {
  const clean = label.trim() || 'Send';
  return clean === clean.toUpperCase() ? clean.charAt(0) + clean.slice(1).toLowerCase() : clean;
}

function autocompleteFor(field: FormField): string | undefined {
  if (field.autocomplete) return field.autocomplete;
  if (field.type === 'email') return 'email';
  if (field.type === 'tel') return 'tel';
  if (/name/i.test(field.name)) return 'name';
  if (/organisation|organization/i.test(field.name)) return 'organization';
  return undefined;
}

export function NativeForm({ form }: { form: FormConfig }) {
  const endpoint = useMemo(() => configuredNativeFormsEndpoint(), []);
  const [values, setValues] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [failure, setFailure] = useState('');
  const [reference, setReference] = useState('');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const dir = languageDir(language);
  const tx = (key: Parameters<typeof shellText>[1], label = '') => shellText(language, key, label);
  useEffect(() => { const c = resolveLanguage(); setLanguage(c); setValues((v) => ({ LanguageUsedForForm: c, ...v })); }, []);
  const startedAt = useRef(new Date());
  const summaryRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const introHtml = stripDemoNote(form.introHtml);
  const closingHtml = stripDemoNote(form.closingHtml);
  const label = nativeFormLabel(form);

  useEffect(() => {
    if (Object.keys(errors).length) summaryRef.current?.focus();
  }, [errors]);
  useEffect(() => {
    if (status === 'success' || status === 'failure') statusRef.current?.focus();
  }, [status]);

  const setValue = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    if (status === 'failure') setStatus('idle');
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;
    const nextErrors = validateNativeFormValues(form, values, language);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (!endpoint) {
      setFailure(
        tx('failureBody')
      );
      setStatus('failure');
      return;
    }

    setStatus('submitting');
    setFailure('');
    try {
      const payload = buildNativeFormPayload({
        form,
        values,
        page: typeof window === 'undefined' ? '' : window.location.pathname,
        startedAt: startedAt.current,
        honeypot,
        language,
      });
      const result = await submitNativeForm({ endpoint, payload });
      setReference(result.reference);
      setStatus('success');
    } catch (error) {
      setFailure(
        error instanceof Error && error.message
          ? `${error.message} ${tx('failureBody')}`
          : tx('failureBody'),
      );
      setStatus('failure');
    }
  };

  if (status === 'success') {
    return (
      <div className="native-form native-form-success" role="status" tabIndex={-1} ref={statusRef} lang={language} dir={dir}>
        <h3>{tx('successTitle')}</h3>
        <p>
          {tx('reference')}: <strong className="native-form-reference" dir="ltr">{reference}</strong></p><p>{tx('office')} {tx('successBody')}
        </p>
        <p>
          {tx('urgent')} <a href="tel:116123" dir="ltr">116 123</a>. {tx('fallback')}  <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a>{' '}
          or email <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>.
        </p>
      </div>
    );
  }

  return (
    <form
      className="native-form"
      data-native-form={form.id}
      noValidate
      onSubmit={submit}
      aria-describedby={`${form.id}-native-note`}
      lang={language}
      dir={dir}
    >
      <div className="field native-form-language">
        <label htmlFor={`${form.id}-language`}>{tx('languageLabel')}</label>
        <select id={`${form.id}-language`} value={language} onChange={(e) => { const c = e.target.value as LanguageCode; setLanguage(c); rememberLanguage(c); setValue('LanguageUsedForForm', c); }}>
          {LANGUAGE_CODES.map((c) => <option key={c} value={c} lang={c}>{LANGUAGE_NAMES[c]}</option>)}
        </select>
      </div>
      <p className="demo-note native-form-note" id={`${form.id}-native-note`}>
        {tx('draftWarning')} {tx('boundary')} {tx('notice')}{' '}
        <a href={content.site.phoneHref} dir="ltr">{content.site.phoneDisplay}</a>.
      </p>

      {Object.keys(errors).length > 0 && (
        <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <h3>{tx('problem')}</h3>
          <ul>
            {Object.entries(errors).map(([name, message]) => (
              <li key={name}><a href={`#${form.id}-${name}`}>{message}</a></li>
            ))}
          </ul>
        </div>
      )}

      {status === 'failure' && (
        <div className="native-form-failure" role="alert" tabIndex={-1} ref={statusRef}>
          <h3>{tx('failureTitle')}</h3>
          <p>{failure}</p>
          <p>
            {tx('fallback')} <a href={content.site.phoneHref} dir="ltr">{content.site.phoneDisplay}</a>,
            or email <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>.
          </p>
        </div>
      )}

      {introHtml && <div className="form-intro" dangerouslySetInnerHTML={{ __html: introHtml }} />}

      {[...form.fields, ...languageShellFields(form.id)].map((field) => {
        const id = `${form.id}-${field.name}`;
        const error = errors[field.name];
        const describedBy = [
          (field.placeholder || field.name === 'LanguageUsedForForm') ? `${id}-hint` : '',
          error ? `${id}-error` : '',
        ].filter(Boolean).join(' ') || undefined;
        const value = values[field.name] ?? '';
        const fieldLabel = FIELD_LABEL_KEYS[field.name] ? tx(FIELD_LABEL_KEYS[field.name]) : field.label;
        const ltrField = field.type === 'email' || field.type === 'tel' || /postcode|age/i.test(field.name);

        if (field.type === 'radio') {
          return (
            <fieldset className="field fieldset native-form-field" key={field.name} aria-describedby={describedBy}>
              <legend>
                {fieldLabel}
                {field.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> ({tx('required')})</span></> : null}
              </legend>
              
              <div className="choice-grid native-choice-grid">
                {field.options?.map((option, index) => (
                  <label className="choice native-choice" key={option.value}>
                    <input
                      id={index === 0 ? id : undefined}
                      type="radio"
                      name={field.name}
                      value={option.value}
                      checked={value === option.value}
                      required={field.required}
                      aria-invalid={!!error}
                      onChange={() => setValue(field.name, option.value)}
                    />
                    <span>{OPTION_LABEL_KEYS[option.value] ? tx(OPTION_LABEL_KEYS[option.value]) : field.name === 'LanguageUsedForForm' ? LANGUAGE_NAMES[option.value as LanguageCode] : nativeOptionLabel(field, option)}</span>
                  </label>
                ))}
              </div>
              {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
            </fieldset>
          );
        }

        if (field.type === 'checkbox') {
          const checkedValue = field.options?.[0]?.value || 'yes';
          return (
            <div className="field native-form-field" key={field.name}>
              <label className="choice choice-wide native-choice">
                <input
                  id={id}
                  type="checkbox"
                  name={field.name}
                  value={checkedValue}
                  checked={value === checkedValue}
                  required={field.required}
                  aria-invalid={!!error}
                  aria-describedby={describedBy}
                  onChange={(event) => setValue(field.name, event.target.checked ? checkedValue : '')}
                />
                <span>
                  {fieldLabel}
                  {field.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> ({tx('required')})</span></> : null}
                </span>
              </label>
              {field.placeholder && <p className="field-hint" id={`${id}-hint`}>{field.placeholder}</p>}
              {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
            </div>
          );
        }

        return (
          <div className="field native-form-field" key={field.name}>
            <label htmlFor={id}>
              {fieldLabel}
              {field.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> ({tx('required')})</span></> : null}
            </label>
            {field.placeholder && <p className="field-hint" id={`${id}-hint`}>{field.placeholder}</p>}{field.name === 'LanguageUsedForForm' && <p className="field-hint" id={`${id}-hint`}>{tx('languageUsedForFormHelp')}</p>}
            {field.type === 'textarea' ? (
              <textarea
                id={id}
                name={field.name}
                rows={field.rows || 5}
                value={value}
                required={field.required}
                maxLength={nativeFieldMaxLength(field)}
                autoComplete={autocompleteFor(field)}
                aria-invalid={!!error}
                aria-describedby={describedBy}
                dir={ltrField ? 'ltr' : 'auto'}
                onChange={(event) => setValue(field.name, event.target.value)}
              />
            ) : field.type === 'select' ? (
              <select
                id={id}
                name={field.name}
                value={value}
                required={field.required}
                aria-invalid={!!error}
                aria-describedby={describedBy}
                onChange={(event) => setValue(field.name, event.target.value)}
              >
                <option value="">{tx('choose')}</option>
                {field.options
                  ?.filter((option) => !/^please choose/i.test(option.value))
                  .map((option) => (
                    <option key={option.value} value={option.value}>
                      {OPTION_LABEL_KEYS[option.value] ? tx(OPTION_LABEL_KEYS[option.value]) : field.name === 'LanguageUsedForForm' ? LANGUAGE_NAMES[option.value as LanguageCode] : nativeOptionLabel(field, option)}
                    </option>
                  ))}
              </select>
            ) : (
              <input
                id={id}
                name={field.name}
                type={field.type}
                value={value}
                required={field.required}
                maxLength={nativeFieldMaxLength(field)}
                autoComplete={autocompleteFor(field)}
                inputMode={field.type === 'tel' ? 'tel' : field.name.toLowerCase().includes('age') ? 'numeric' : undefined}
                aria-invalid={!!error}
                aria-describedby={describedBy}
                dir={ltrField ? 'ltr' : 'auto'}
                onChange={(event) => setValue(field.name, event.target.value)}
              />
            )}
            {field.type === 'email' && value && [...value].some((ch) => ch.charCodeAt(0) > 127) && <p className="field-hint">{tx('emailScriptWarning')}</p>}
            {field.name === 'NameEnglishLetters' && <p className="field-hint">{tx('nameEnglishHelp')}</p>}
            {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
          </div>
        );
      })}

      <div
        className="native-form-honeypot"
        aria-hidden="true"
        style={{ position: 'absolute', left: '-10000px', width: '1px', height: '1px', overflow: 'hidden' }}
      >
        <label>
          Leave this field empty
          <input
            type="text"
            name="website"
            value={honeypot}
            tabIndex={-1}
            autoComplete="off"
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </label>
      </div>

      {closingHtml && <div className="form-closing" dangerouslySetInnerHTML={{ __html: closingHtml }} />}

      <p className="native-form-what-next">{tx('office')} {tx('successBody')}</p>
      <button
        className="button button-primary form-submit native-form-submit"
        type="submit"
        disabled={status === 'submitting'}
        aria-disabled={status === 'submitting'}
      >
        {status === 'submitting' ? tx('sending') : language === 'en' ? displaySubmitLabel(form.submitLabel) : tx('submit')}
      </button>
      <p className="native-form-status" aria-live="polite">
        {status === 'submitting' ? tx('sendingWait') : ''}
      </p>

      {form.googleFormUrl && (
        <p className="native-form-fallback">
          {tx('fallback')} 
          <a href={form.googleFormUrl} target="_blank" rel="noopener noreferrer">
            {tx('fallbackLink')}{language === 'en' ? ` (${label})` : ''}<span className="sr-only"> ({tx('newTab')})</span>
          </a>
          .
        </p>
      )}
    </form>
  );
}
