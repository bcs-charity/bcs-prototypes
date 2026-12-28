import type { FormConfig, FormField } from '../content/types';
import { detectScript, shellText, FIELD_LABEL_KEYS, type LanguageCode } from './language-shell';

export const NATIVE_FORM_IDS = ['contact', 'referral', 'feedback', 'training'] as const;
export type NativeFormId = (typeof NATIVE_FORM_IDS)[number];

export const NATIVE_FORM_LABELS: Record<NativeFormId, string> = {
  contact: 'Contact form',
  referral: 'Child referral form',
  feedback: 'Feedback form',
  training: 'Training enquiry form',
};

export const NATIVE_FORM_NOTICE =
  'Your answers are sent to Bereavement Care only when you press Submit and see a confirmation reference. ' +
  'For urgent or time-sensitive messages, call 020 8427 5720 or email admin@bereavementcareandsupport.co.uk.';
/** @deprecated Use NATIVE_FORM_NOTICE. */
export const NATIVE_FORM_CHECKING_NOTICE = NATIVE_FORM_NOTICE;

export const NATIVE_FORM_MIN_COMPLETION_MS = 3000;
export const NATIVE_FORM_MAX_PAYLOAD_BYTES = 32768;

export interface NativeFormAnswer {
  name: string;
  label: string;
  value: string;
  displayValue: string;
}

export interface NativeFormPayload {
  version: 1;
  formId: NativeFormId;
  formLabel: string;
  page: string;
  submittedAt: string;
  replyTo: string;
  answers: NativeFormAnswer[];
  metadata: {
    startedAt: string;
    elapsedMs: number;
    honeypot: string;
    language: LanguageCode;
    answerScripts: Record<string, string>;
  };
}

export interface NativeFormSuccess {
  ok: true;
  reference: string;
}

export function isNativeFormId(id: string): id is NativeFormId {
  return (NATIVE_FORM_IDS as readonly string[]).includes(id);
}

export function nativeFormLabel(form: Pick<FormConfig, 'id' | 'googleFormLabel'>): string {
  if (isNativeFormId(form.id)) return NATIVE_FORM_LABELS[form.id];
  return form.googleFormLabel || `${form.id.charAt(0).toUpperCase()}${form.id.slice(1)} form`;
}

/**
 * The endpoint is deliberately build-time configuration, not CMS content:
 * a stale CMS document must never be able to redirect bereaved people's
 * answers to another destination. Only a charity Apps Script web-app
 * deployment URL is accepted.
 */
export function validateNativeFormsEndpoint(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const candidate = value.trim();
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com') return null;
    if (!/^\/macros\/(?:u\/\d+\/)?s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)) return null;
    if (url.username || url.password || url.search || url.hash) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function configuredNativeFormsEndpoint(): string | null {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  return validateNativeFormsEndpoint(env?.VITE_BCS_FORMS_ENDPOINT);
}

export function nativeFieldMaxLength(field: FormField): number {
  if (field.type === 'textarea') return 5000;
  if (field.type === 'email') return 254;
  if (field.type === 'tel') return 40;
  if (field.type === 'radio' || field.type === 'select' || field.type === 'checkbox') return 200;
  return 500;
}

export function nativeOptionLabel(field: FormField, option: { value: string; label: string }): string {
  // Extracted radio options historically repeat the question as every
  // option label; the value carries the real choice. Present the choice.
  if (!option.label || option.label.trim() === field.label.trim()) return option.value;
  return option.label;
}

function cleanLabel(label: string): string {
  return label.replace(/\*$/, '').trim();
}

export function languageShellFields(formId: string): FormField[] {
  if (formId === 'feedback') return [];
  const base: FormField[] = [
    { name: 'LanguageUsedForForm', label: 'Language you are using for this form', type: 'select', required: false, locked: false, options: ['en','ro','gu','pa','ta','ur','pl','ar'].map((v) => ({ value: v, label: v })) },
    { name: 'BilingualAdult', label: 'Do you have a bilingual adult who can help with a call?', type: 'radio', required: false, locked: false, options: [{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'not-sure',label:'Not sure'}] },
    { name: 'SafeContact', label: 'What is the safest way to contact you?', type: 'radio', required: false, locked: false, options: [{value:'phone',label:'Phone call'},{value:'text',label:'Text message'},{value:'email',label:'Email'},{value:'any',label:'Any of these'}] },
    { name: 'SafeTimes', label: 'Safe times to contact you', type: 'text', required: false, locked: false },
    { name: 'VoicemailSafe', label: 'Is it safe to leave a voicemail?', type: 'radio', required: false, locked: false, options: [{value:'voicemail-yes',label:'Yes, safe'},{value:'voicemail-no',label:'No, not safe'}] },
  ];
  if (formId === 'contact' || formId === 'referral') base.push({ name: 'NameEnglishLetters', label: 'Name in English letters, if you know it', type: 'text', required: false, locked: false });
  return base;
}

function valueForField(values: Record<string,string>, name:string):string { return String(values[name] ?? (name==='LanguageUsedForForm' ? values.PreferredLanguage ?? '' : '')).trim(); }

export function validateNativeFormValues(
  form: FormConfig,
  values: Record<string, string>,
  language: LanguageCode = 'en',
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of [...form.fields, ...languageShellFields(form.id)]) {
    const value = valueForField(values, field.name);
    const label = FIELD_LABEL_KEYS[field.name] ? shellText(language, FIELD_LABEL_KEYS[field.name]) : cleanLabel(field.label);
    if (field.required && !value) {
      errors[field.name] = field.type === 'checkbox'
        ? shellText(language, 'confirmError', label)
        : shellText(language, 'requiredError', label);
      continue;
    }
    if (!value) continue;
    if (value.length > nativeFieldMaxLength(field)) {
      errors[field.name] = shellText(language, 'tooLong', label);
      continue;
    }
    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors[field.name] = shellText(language, 'emailError');
      continue;
    }
    if ((field.type === 'radio' || field.type === 'select' || field.type === 'checkbox') && field.options?.length) {
      const allowed = field.options
        .map((option) => option.value)
        .filter((optionValue) => !/^please choose/i.test(optionValue));
      if (!allowed.includes(value)) errors[field.name] = shellText(language, 'chooseError', label);
    }
  }
  return errors;
}

export function buildNativeFormPayload(args: {
  form: FormConfig;
  values: Record<string, string>;
  page: string;
  startedAt: Date;
  submittedAt?: Date;
  honeypot?: string;
  language?: LanguageCode;
}): NativeFormPayload {
  const { form, values, page, startedAt } = args;
  if (!isNativeFormId(form.id)) throw new Error(`Unsupported native form: ${form.id}`);
  const submittedAt = args.submittedAt ?? new Date();
  const answers = [...form.fields, ...languageShellFields(form.id)].map((field) => {
    const value = valueForField(values, field.name);
    const option = field.options?.find((candidate) => candidate.value === value);
    return {
      name: field.name,
      label: cleanLabel(field.label),
      value,
      displayValue: option ? nativeOptionLabel(field, option) : value,
    };
  });
  const replyField = form.fields.find((field) => field.type === 'email');
  const replyTo = replyField ? String(values[replyField.name] ?? '').trim() : '';
  return {
    version: 1,
    formId: form.id,
    formLabel: nativeFormLabel(form),
    page: page.slice(0, 200),
    submittedAt: submittedAt.toISOString(),
    replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? replyTo : '',
    answers,
    metadata: {
      startedAt: startedAt.toISOString(),
      elapsedMs: Math.max(0, submittedAt.getTime() - startedAt.getTime()),
      honeypot: String(args.honeypot ?? '').slice(0, 200),
      language: args.language ?? 'en',
      answerScripts: Object.fromEntries(answers.filter((a) => a.value).map((a) => [a.name, detectScript(a.value)])),
    },
  };
}

export function nativePayloadByteLength(payload: NativeFormPayload): number {
  return new TextEncoder().encode(JSON.stringify(payload)).length;
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/**
 * Apps Script web apps do not offer a conventional CORS preflight flow for
 * JSON posts. A text/plain body avoids the preflight while still carrying
 * JSON text; the script parses it explicitly. Success is claimed only for
 * an explicit { ok: true, reference } JSON response after redirects.
 */
export async function submitNativeForm(args: {
  endpoint: string;
  payload: NativeFormPayload;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}): Promise<NativeFormSuccess> {
  const endpoint = validateNativeFormsEndpoint(args.endpoint);
  if (!endpoint) throw new Error('Native forms endpoint is not configured safely.');
  if (nativePayloadByteLength(args.payload) > NATIVE_FORM_MAX_PAYLOAD_BYTES) {
    throw new Error('This form is too long to send. Please shorten your answers and try again.');
  }
  const fetchImpl = args.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller
    ? setTimeout(() => controller.abort(), args.timeoutMs ?? 20000)
    : null;
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(args.payload),
      credentials: 'omit',
      redirect: 'follow',
      referrerPolicy: 'strict-origin-when-cross-origin',
      signal: controller?.signal,
    });
    const text = await response.text();
    let data: unknown = null;
    try { data = JSON.parse(text); } catch { data = null; }
    const result = data as { ok?: unknown; reference?: unknown; error?: unknown } | null;
    if (!response.ok || result?.ok !== true || typeof result.reference !== 'string' || !result.reference) {
      const message = typeof result?.error === 'string' && result.error
        ? result.error
        : 'We could not confirm that your message was received.';
      throw new Error(message);
    }
    return { ok: true, reference: result.reference };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
