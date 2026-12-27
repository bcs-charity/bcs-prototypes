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
  validateNativeFormValues,
} from '../lib/native-forms';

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
    const nextErrors = validateNativeFormValues(form, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (!endpoint) {
      setFailure(
        'This native form is still being checked and is not connected yet, so nothing has been sent. ' +
        'Your answers are still here. Please use the fallback form link below, or contact us by phone or email.',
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
      });
      const result = await submitNativeForm({ endpoint, payload });
      setReference(result.reference);
      setStatus('success');
    } catch (error) {
      setFailure(
        error instanceof Error && error.message
          ? `${error.message} Your answers are still here, so you can try again.`
          : 'We could not confirm that your message was received. Your answers are still here, so you can try again.',
      );
      setStatus('failure');
    }
  };

  if (status === 'success') {
    return (
      <div className="native-form native-form-success" role="status" tabIndex={-1} ref={statusRef}>
        <h3>Thank you. Your message has been received.</h3>
        <p>
          Reference: <strong>{reference}</strong>. Our office is open Monday, Wednesday and Thursday,
          9am to 3pm. We will read your message during office hours.
        </p>
        <p>
          If you need someone now, call Samaritans free on <a href="tel:116123">116 123</a> at any time.
          To contact Bereavement Care, call <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a>{' '}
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
    >
      <p className="demo-note native-form-note" id={`${form.id}-native-note`}>
        <strong>Checking version:</strong> this native Bereavement Care form is not yet proved end to end.
        Please do not rely on it for urgent or time-sensitive messages; call{' '}
        <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a> or email{' '}
        <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>.
        Your answers are sent only when you press Submit and see a confirmation reference.
      </p>

      {Object.keys(errors).length > 0 && (
        <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <h3>There is a problem</h3>
          <ul>
            {Object.entries(errors).map(([name, message]) => (
              <li key={name}><a href={`#${form.id}-${name}`}>{message}</a></li>
            ))}
          </ul>
        </div>
      )}

      {status === 'failure' && (
        <div className="native-form-failure" role="alert" tabIndex={-1} ref={statusRef}>
          <h3>Your message has not been confirmed</h3>
          <p>{failure}</p>
          <p>
            You can try again below, call <a href={content.site.phoneHref}>{content.site.phoneDisplay}</a>,
            or email <a className="email-link" href={`mailto:${content.site.email}`}>{content.site.email}</a>.
          </p>
        </div>
      )}

      {introHtml && <div className="form-intro" dangerouslySetInnerHTML={{ __html: introHtml }} />}

      {form.fields.map((field) => {
        const id = `${form.id}-${field.name}`;
        const error = errors[field.name];
        const describedBy = [
          field.placeholder ? `${id}-hint` : '',
          error ? `${id}-error` : '',
        ].filter(Boolean).join(' ') || undefined;
        const value = values[field.name] ?? '';

        if (field.type === 'radio') {
          return (
            <fieldset className="field fieldset native-form-field" key={field.name} aria-describedby={describedBy}>
              <legend>
                {field.label}
                {field.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> (required)</span></> : null}
              </legend>
              {field.placeholder && <p className="field-hint" id={`${id}-hint`}>{field.placeholder}</p>}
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
                    <span>{nativeOptionLabel(field, option)}</span>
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
                  {field.label}
                  {field.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> (required)</span></> : null}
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
              {field.label}
              {field.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> (required)</span></> : null}
            </label>
            {field.placeholder && <p className="field-hint" id={`${id}-hint`}>{field.placeholder}</p>}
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
                <option value="">Choose an option</option>
                {field.options
                  ?.filter((option) => !/^please choose/i.test(option.value))
                  .map((option) => (
                    <option key={option.value} value={option.value}>
                      {nativeOptionLabel(field, option)}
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
                onChange={(event) => setValue(field.name, event.target.value)}
              />
            )}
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

      <button
        className="button button-primary form-submit native-form-submit"
        type="submit"
        disabled={status === 'submitting'}
        aria-disabled={status === 'submitting'}
      >
        {status === 'submitting' ? 'Sending…' : displaySubmitLabel(form.submitLabel)}
      </button>
      <p className="native-form-status" aria-live="polite">
        {status === 'submitting' ? 'Sending your message. Please wait for the confirmation reference.' : ''}
      </p>

      {form.googleFormUrl && (
        <p className="native-form-fallback">
          {endpoint
            ? 'If this form does not work for you, '
            : 'While this native form is being checked, you can '}
          <a href={form.googleFormUrl} target="_blank" rel="noopener noreferrer">
            open the fallback {label.toLowerCase()} in a new tab
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </p>
      )}
    </form>
  );
}
