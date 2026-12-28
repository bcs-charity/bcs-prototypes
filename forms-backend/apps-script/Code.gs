/**
 * Bereavement Care native forms backend.
 *
 * Deploy this in the charity Google Workspace account, never in a personal
 * account. It accepts native website form submissions and emails the answers
 * to admin@bereavementcareandsupport.co.uk. Email is the record by default;
 * optional Sheet logging is off unless Dave enables it deliberately.
 */

var BCS_DEFAULT_RECIPIENT = 'admin@bereavementcareandsupport.co.uk';
var BCS_MAX_PAYLOAD_BYTES = 32768;
var BCS_MIN_COMPLETION_MS = 3000;

var BCS_FORMS = {
  contact: {
    label: 'Contact form',
    fields: [
      { name: 'Name', label: 'Name', required: true, maxLength: 500 },
      { name: 'Email', label: 'Email', required: true, maxLength: 254, type: 'email' },
      { name: 'Phone', label: 'Phone Number', required: false, maxLength: 40 },
      { name: 'Message', label: 'Message', required: false, maxLength: 5000 }
    ]
  },
  referral: {
    label: 'Child referral form',
    safeguarding: true,
    fields: [
      { name: 'ReferrerName', label: 'Your name', required: true, maxLength: 500 },
      { name: 'ReferrerEmail', label: 'Your email', required: true, maxLength: 254, type: 'email' },
      { name: 'ReferrerPhone', label: 'Your phone number', required: false, maxLength: 40 },
      { name: 'Role', label: 'Your relationship / role', required: true, maxLength: 500 },
      { name: 'ChildFirstName', label: "Child's first name", required: true, maxLength: 500 },
      { name: 'ChildAge', label: "Child's age", required: true, maxLength: 500 },
      { name: 'WhoDied', label: 'Who has died?', required: false, maxLength: 500 },
      { name: 'Needs', label: 'Any additional needs or safe-contact instructions', required: false, maxLength: 5000 },
      {
        name: 'Consent',
        label: 'I have permission to make this referral and share these details with Bereavement Care.',
        required: true,
        maxLength: 200,
        options: ['on']
      }
    ]
  },
  feedback: {
    label: 'Feedback form',
    fields: [
      {
        name: 'SupportType', label: 'Which type of support did you receive?', required: true, maxLength: 200,
        options: [
          'One to one at home',
          'One to one in the Lodge or other premises',
          'One to one at a drop-in',
          'One to one by telephone',
          'One to one by video (Zoom/Skype/Teams)',
          'Drop-in group / cafe participant',
          'The Bereavement Journey course participant'
        ]
      },
      {
        name: 'Overall', label: 'Overall, how would you describe the support you received?', required: true, maxLength: 200,
        options: ['Extremely helpful and supportive', 'Very helpful', 'Somewhat helpful', 'Not very helpful', 'Not helpful at all']
      },
      {
        name: 'FirstContact', label: 'How do you feel about your first contact with the Bereavement Care office?', required: true, maxLength: 200,
        options: ['Very satisfied', 'Satisfied', 'Neither satisfied nor dissatisfied', 'Dissatisfied', 'Very dissatisfied']
      },
      { name: 'Detail', label: 'Please add any further detail that will help us improve our service', required: false, maxLength: 5000 },
      {
        name: 'Listening', label: 'How well did our volunteer listen to you?', required: true, maxLength: 200,
        options: ['Very well', 'Well', 'Neutral', 'Not very well', 'Not well at all']
      },
      {
        name: 'Recommend', label: 'Would you recommend our service?', required: true, maxLength: 200,
        options: ['Definitely', 'Probably', 'Unsure', 'Probably not', 'Definitely not']
      },
      {
        name: 'Impact', label: 'To what extent do you feel the visits helped you in your grief journey?', required: true, maxLength: 200,
        options: [
          'They made a significant positive difference',
          'They were helpful',
          'They were a little helpful',
          "They didn't really help me",
          'They made things more difficult'
        ]
      },
      {
        name: 'WebsiteRating', label: 'How would you rate our website? (1 is poor, 5 is excellent)', required: false, maxLength: 200,
        options: ['1', '2', '3', '4', '5']
      },
      { name: 'Suggestions', label: 'Please share any suggestions for improvement to help others', required: false, maxLength: 5000 },
      { name: 'Experience', label: 'If there is anything you can share about your experience, please add it here', required: false, maxLength: 5000 }
    ]
  },
  training: {
    label: 'Training enquiry form',
    fields: [
      { name: 'Name', label: 'Name', required: true, maxLength: 500 },
      { name: 'Email', label: 'Email', required: true, maxLength: 254, type: 'email' },
      { name: 'Phone', label: 'Phone Number', required: false, maxLength: 40 },
      {
        name: 'Course', label: 'Course', required: true, maxLength: 200,
        options: ['Initial Bereavement Training Course', 'Children & Grief Course', 'Training for your organisation']
      },
      { name: 'Organisation', label: 'Organisation / sponsor (if any)', required: false, maxLength: 500 },
      { name: 'Message', label: 'Anything we should know?', required: false, maxLength: 5000 }
    ]
  }
};

var BCS_LANGUAGE_FIELDS = [
  { name: 'LanguageUsedForForm', label: 'Language you are using for this form', required: false, maxLength: 10, options: ['en','ro','gu','pa','ta','ur','pl','ar'] },
  { name: 'BilingualAdult', label: 'Bilingual adult can help with a call', required: false, maxLength: 20, options: ['yes','no','not-sure'] },
  { name: 'SafeContact', label: 'Safest contact method', required: false, maxLength: 20, options: ['phone','text','email','any'] },
  { name: 'SafeTimes', label: 'Safe times to contact', required: false, maxLength: 500 },
  { name: 'VoicemailSafe', label: 'Safe to leave voicemail', required: false, maxLength: 20, options: ['voicemail-yes','voicemail-no'] },
  { name: 'NameEnglishLetters', label: 'Name in English letters', required: false, maxLength: 500 }
];
var BCS_LANGUAGE_NAMES = { en:'English', ro:'Romanian', gu:'Gujarati', pa:'Punjabi', ta:'Tamil', ur:'Urdu', pl:'Polish', ar:'Arabic' };

function doGet() {
  return bcsJson_({ ok: true, service: 'Bereavement Care native forms' });
}

function doPost(e) {
  try {
    var raw = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : '';
    if (!raw || bcsByteLength_(raw) > BCS_MAX_PAYLOAD_BYTES) {
      return bcsJson_({ ok: false, error: 'This form is too long to send. Please shorten your answers and try again.' });
    }
    var payload;
    try {
      payload = JSON.parse(raw);
    } catch (parseError) {
      return bcsJson_({ ok: false, error: 'We could not read that form submission.' });
    }

    var checked = bcsValidatePayload_(payload);
    if (!checked.ok) return bcsJson_({ ok: false, error: checked.error });

    var rate = bcsCheckRateLimit_(checked.value);
    if (!rate.ok) return bcsJson_({ ok: false, error: rate.error });

    var reference = bcsReference_();
    var routing = bcsRecipient_();
    var email = bcsComposeEmail_(checked.value, reference, routing.testMode);
    var options = { name: routing.testMode ? 'Bereavement Care website TEST' : 'Bereavement Care website' };
    if (checked.value.replyTo) options.replyTo = checked.value.replyTo;
    MailApp.sendEmail(routing.recipient, email.subject, email.body, options);

    bcsMaybeLogToSheet_(checked.value, reference);
    return bcsJson_({ ok: true, reference: reference });
  } catch (error) {
    console.error('Native form submission failed: ' + (error && error.message ? error.message : error));
    return bcsJson_({ ok: false, error: 'We could not confirm that your message was received.' });
  }
}

function bcsValidatePayload_(payload) {
  function fail(error) { return { ok: false, error: error }; }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return fail('We could not read that form submission.');

  var allowedKeys = ['version', 'formId', 'formLabel', 'page', 'submittedAt', 'replyTo', 'answers', 'metadata'];
  for (var key in payload) {
    if (allowedKeys.indexOf(key) === -1) return fail('This form submission contained an unexpected field.');
  }
  if (payload.version !== 1) return fail('This form version is not supported.');
  var definition = BCS_FORMS[payload.formId];
  if (!definition) return fail('This form is not recognised.');
  if (typeof payload.page !== 'string' || payload.page.length > 200 || /[\r\n]/.test(payload.page)) {
    return fail('This form submission contained an invalid page reference.');
  }
  if (typeof payload.submittedAt !== 'string' || isNaN(Date.parse(payload.submittedAt))) {
    return fail('This form submission contained an invalid time.');
  }
  if (!Array.isArray(payload.answers)) return fail('This form submission did not include answers.');

  var metadata = payload.metadata;
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return fail('This form submission was incomplete.');
  var metadataKeys = ['startedAt', 'elapsedMs', 'honeypot', 'language', 'answerScripts'];
  for (var metadataKey in metadata) {
    if (metadataKeys.indexOf(metadataKey) === -1) return fail('This form submission contained unexpected metadata.');
  }
  if (typeof metadata.honeypot !== 'string' || metadata.honeypot.trim() !== '') {
    return fail('We could not accept that form submission.');
  }
  if (typeof metadata.elapsedMs !== 'number' || !isFinite(metadata.elapsedMs) || metadata.elapsedMs < BCS_MIN_COMPLETION_MS) {
    return fail('Please take a moment to check your answers, then try again.');
  }
  if (typeof metadata.startedAt !== 'string' || isNaN(Date.parse(metadata.startedAt))) {
    return fail('This form submission contained an invalid start time.');
  }

  var language = typeof metadata.language === 'string' && BCS_LANGUAGE_NAMES[metadata.language] ? metadata.language : 'en';
  var answerScripts = metadata.answerScripts && typeof metadata.answerScripts === 'object' && !Array.isArray(metadata.answerScripts) ? metadata.answerScripts : {};
  var byName = {};
  for (var i = 0; i < payload.answers.length; i++) {
    var answer = payload.answers[i];
    if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return fail('This form submission contained an invalid answer.');
    var answerKeys = ['name', 'label', 'value', 'displayValue'];
    for (var answerKey in answer) {
      if (answerKeys.indexOf(answerKey) === -1) return fail('This form submission contained an unexpected answer field.');
    }
    if (typeof answer.name !== 'string' || typeof answer.value !== 'string') {
      return fail('This form submission contained an invalid answer.');
    }
    if (Object.prototype.hasOwnProperty.call(byName, answer.name)) return fail('This form submission contained a duplicate answer.');
    byName[answer.name] = answer.value.trim();
  }

  var canonicalAnswers = [];
  var emailAnswer = '';
  for (var f = 0; f < definition.fields.length; f++) {
    var field = definition.fields[f];
    if (!Object.prototype.hasOwnProperty.call(byName, field.name)) {
      return fail('This form submission was missing an answer.');
    }
    var value = byName[field.name];
    delete byName[field.name];
    if (field.required && !value) return fail(field.label + ' is required.');
    if (value.length > field.maxLength) return fail(field.label + ' is too long. Please shorten it and try again.');
    if (field.type === 'email' && value) {
      if (!bcsIsEmail_(value)) return fail('Enter an email address in the format name@example.org.');
      emailAnswer = value;
    }
    if (field.options && value && field.options.indexOf(value) === -1) {
      return fail('Choose an option for ' + field.label + '.');
    }
    canonicalAnswers.push({ name: field.name, label: field.label, value: value, displayValue: value });
  }
  if (Object.prototype.hasOwnProperty.call(byName, 'PreferredLanguage')) { if (!Object.prototype.hasOwnProperty.call(byName, 'LanguageUsedForForm')) byName.LanguageUsedForForm = byName.PreferredLanguage; delete byName.PreferredLanguage; }
  for (var lf = 0; lf < BCS_LANGUAGE_FIELDS.length; lf++) {
    var lfield = BCS_LANGUAGE_FIELDS[lf];
    if (!Object.prototype.hasOwnProperty.call(byName, lfield.name)) continue;
    var lvalue = byName[lfield.name]; delete byName[lfield.name];
    if (lvalue.length > lfield.maxLength) return fail(lfield.label + ' is too long.');
    if (lfield.options && lvalue && lfield.options.indexOf(lvalue) === -1) return fail('Choose an option for ' + lfield.label + '.');
    canonicalAnswers.push({ name: lfield.name, label: lfield.label, value: lvalue, displayValue: lfield.name === 'LanguageUsedForForm' && BCS_LANGUAGE_NAMES[lvalue] ? BCS_LANGUAGE_NAMES[lvalue] + ' (' + lvalue + ')' : lvalue });
  }
  for (var unknown in byName) return fail('This form submission contained an unknown answer.');

  var replyTo = typeof payload.replyTo === 'string' ? payload.replyTo.trim() : '';
  if (replyTo && !bcsIsEmail_(replyTo)) return fail('Enter an email address in the format name@example.org.');
  if (emailAnswer && replyTo !== emailAnswer) return fail('This form submission contained an invalid reply address.');
  if (!emailAnswer && replyTo) return fail('This form submission contained an invalid reply address.');

  return {
    ok: true,
    value: {
      formId: payload.formId,
      formLabel: definition.label,
      safeguarding: Boolean(definition.safeguarding),
      page: payload.page,
      submittedAt: payload.submittedAt,
      replyTo: replyTo,
      language: language,
      answerScripts: answerScripts,
      answers: canonicalAnswers
    }
  };
}

function bcsComposeEmail_(submission, reference, testMode) {
  var lines = [];
  if (testMode) {
    lines.push('*** TEST MODE — TEST RECIPIENT OVERRIDE ***');
    lines.push('This message was sent to the BCS_FORMS_TEST_RECIPIENT script property for testing only.');
    lines.push('Do not use test mode for real bereaved submissions.');
    lines.push('');
  }
  lines.push('A new ' + submission.formLabel.toLowerCase() + ' was submitted on the Bereavement Care website.');
  lines.push('');
  lines.push('Reference: ' + reference);
  lines.push('Form: ' + submission.formLabel);
  lines.push('Page: ' + (submission.page || 'Not recorded'));
  lines.push('Submitted: ' + submission.submittedAt);
  if (submission.replyTo) lines.push('Reply to: ' + submission.replyTo);
  if (submission.language) lines.push('Language used for form: ' + (BCS_LANGUAGE_NAMES[submission.language] || submission.language) + ' (' + submission.language + '). Support is in English; no translators provided; visitor may bring a bilingual adult.');
  if (submission.answerScripts) {
    var scriptLines = [];
    for (var scriptName in submission.answerScripts) scriptLines.push(scriptName + '=' + String(submission.answerScripts[scriptName]).slice(0, 40));
    if (scriptLines.length) lines.push('Answer scripts: ' + scriptLines.join(', '));
  }
  lines.push('');
  lines.push('Answers');
  lines.push('-------');
  submission.answers.forEach(function(answer) {
    lines.push(answer.label + ':');
    lines.push(answer.displayValue || '(blank)');
    lines.push('');
  });
  lines.push('Please handle these details in line with Bereavement Care confidentiality and safeguarding procedures.');
  return {
    subject: bcsSubjectFor_(submission, reference, testMode),
    body: lines.join('\n')
  };
}

function bcsSubjectFor_(submission, reference, testMode) {
  var prefix = (testMode ? '[TEST] ' : '') + (submission.safeguarding ? '[Safeguarding] ' : '');
  return bcsSanitiseHeader_(prefix + 'Website ' + submission.formLabel + ' — ' + reference);
}

function bcsSanitiseHeader_(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
}

function bcsIsEmail_(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '')) && !/[\r\n]/.test(String(value || ''));
}

function bcsByteLength_(value) {
  // Apps Script strings are UTF-16; this conservative estimate is enough for
  // the payload guard and avoids depending on a Blob for every request.
  return unescape(encodeURIComponent(String(value || ''))).length;
}

function bcsReference_() {
  var now = new Date();
  var stamp = Utilities.formatDate(now, 'Europe/London', 'yyyyMMdd');
  var suffix;
  if (typeof Utilities !== 'undefined' && Utilities.getUuid) {
    suffix = Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase();
  } else {
    suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  return 'BCS-' + stamp + '-' + suffix;
}

function bcsRecipientFromProperties_(getProperty) {
  var testRecipient = String(getProperty('BCS_FORMS_TEST_RECIPIENT') || '').trim();
  if (testRecipient) {
    if (!bcsIsEmail_(testRecipient)) throw new Error('Configured test form recipient is invalid.');
    return { recipient: testRecipient, testMode: true };
  }
  var recipient = String(getProperty('RECIPIENT_EMAIL') || BCS_DEFAULT_RECIPIENT).trim();
  if (!bcsIsEmail_(recipient)) throw new Error('Configured form recipient is invalid.');
  return { recipient: recipient, testMode: false };
}

function bcsRecipient_() {
  var properties = PropertiesService.getScriptProperties();
  return bcsRecipientFromProperties_(function(name) { return properties.getProperty(name); });
}

function bcsCheckRateLimit_(submission) {
  try {
    var properties = PropertiesService.getScriptProperties();
    var limit = Number(properties.getProperty('RATE_LIMIT_PER_HOUR') || '10');
    if (!isFinite(limit) || limit <= 0) return { ok: true };
    var identity = submission.replyTo || submission.formId;
    var digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      submission.formId + ':' + identity.toLowerCase(),
      Utilities.Charset.UTF_8
    );
    var key = 'bcs-form-' + digest.map(function(byte) {
      return ('0' + (byte & 255).toString(16)).slice(-2);
    }).join('').slice(0, 40);
    var cache = CacheService.getScriptCache();
    var count = Number(cache.get(key) || '0');
    if (count >= limit) {
      return { ok: false, error: 'Too many messages have been sent from this address recently. Please call or email us instead.' };
    }
    cache.put(key, String(count + 1), 3600);
    return { ok: true };
  } catch (error) {
    // Best effort only: Apps Script cache/property failures must not block a
    // bereaved person. The honeypot, timing and validation guards still apply.
    console.error('Native form rate-limit check failed: ' + (error && error.message ? error.message : error));
    return { ok: true };
  }
}

function bcsMaybeLogToSheet_(submission, reference) {
  try {
    var properties = PropertiesService.getScriptProperties();
    if (properties.getProperty('ENABLE_SHEET_LOG') !== 'true') return;
    var sheetId = properties.getProperty('SHEET_ID');
    if (!sheetId) return;
    var spreadsheet = SpreadsheetApp.openById(sheetId);
    var sheet = spreadsheet.getSheetByName('Native form submissions') || spreadsheet.insertSheet('Native form submissions');
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Reference', 'Submitted', 'Form', 'Page', 'Reply to', 'Answers JSON']);
    }
    sheet.appendRow([
      reference,
      submission.submittedAt,
      submission.formLabel,
      submission.page,
      submission.replyTo,
      JSON.stringify(submission.answers)
    ]);
  } catch (error) {
    // Email is the primary record. A Sheet failure after email delivery must
    // not tell the visitor to resubmit and create a duplicate.
    console.error('Native form Sheet log failed: ' + (error && error.message ? error.message : error));
  }
}

function bcsJson_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

// Allows Node tests to load the pure validation/composition logic without
// sending email. Apps Script ignores this guard.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    BCS_FORMS: BCS_FORMS,
    bcsValidatePayload_: bcsValidatePayload_,
    bcsComposeEmail_: bcsComposeEmail_,
    bcsSubjectFor_: bcsSubjectFor_,
    bcsSanitiseHeader_: bcsSanitiseHeader_,
    bcsIsEmail_: bcsIsEmail_,
    bcsRecipientFromProperties_: bcsRecipientFromProperties_
  };
}
