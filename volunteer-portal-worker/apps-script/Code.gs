/**
 * BCS volunteer portal — Google Workspace bridge (dummy/no sensitive data).
 *
 * Deploy in the charity Workspace account Dave administers
 * (davescott@bereavementcareandsupport.co.uk), as a Web App executing
 * as the deploying user, anyone-with-link plus a shared-secret token
 * (Script Property BRIDGE_TOKEN; the same value lives only in the
 * Cloudflare Worker secret store, never in chat/repo). Jon has full
 * access for experiment/development; no sensitive data belongs in
 * this bridge. It complements, and must not replace, the native
 * forms Apps Script that sends to admin@.
 *
 * Actions (POST JSON {action, token, ...}):
 *  - health: bridge health check
 *  - digestDraft: create a Gmail draft digest (never sends)
 *  - calendarEvent: create a dummy team calendar event with Meet
 *  - sheetAppend: append a dummy row to the rota/resources sheet
 *  - driveList: list dummy experiment folder files
 * GET health requires ?token=. Every action is dummy-labelled and
 * fail-closed when BRIDGE_TOKEN is missing or does not match.
 */
const CONFIG = {
  folderId: '1pAoKSuyTEtz8GUvsFOoQeZfodoTh3bQO',
  sheetId: '1FW-8bU1JaNUV8TIT8HtyhOcmYBmYnS76WhONnzCqt2s',
  calendarId: '6e92b29e7a9b3306140848718eb1968ed5b805a8d0cfac598fde71d316b591c4@group.calendar.google.com',
  digestTo: 'jlscott.uk@gmail.com,davescott@bereavementcareandsupport.co.uk',
};

function setupBridgeToken() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('BRIDGE_TOKEN')) {
    props.setProperty('BRIDGE_TOKEN', Utilities.getUuid() + Utilities.getUuid());
  }
  Logger.log('BRIDGE_TOKEN is set: ' + Boolean(props.getProperty('BRIDGE_TOKEN')));
}

function authorised_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('BRIDGE_TOKEN');
  return Boolean(expected) && String(token || '') === expected;
}

function doGet(e) {
  if (!authorised_(e && e.parameter && e.parameter.token)) {
    return json_({ ok: false, error: 'unauthorised' });
  }
  return json_({ ok: true, service: 'bcs-volunteer-workspace-bridge', dummyData: true });
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) {
    return json_({ ok: false, error: 'invalid json' });
  }
  if (!authorised_(body.token)) {
    return json_({ ok: false, error: 'unauthorised' });
  }
  if (body.action === 'health') {
    return json_({ ok: true, service: 'bcs-volunteer-workspace-bridge', dummyData: true });
  }
  const text = String(body.text || '').slice(0, 800);
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) || /\b\d{3}\s?\d{3}\s?\d{4}\b/.test(text)) {
    return json_({ ok: false, error: 'boundary: no contact details or identifiers' });
  }
  switch (body.action) {
    case 'digestDraft': {
      const draft = GmailApp.createDraft(CONFIG.digestTo,
        'Volunteer portal weekly digest — DUMMY',
        'Dummy digest experiment. No sensitive or client data.\n\n' + text);
      return json_({ ok: true, draftId: draft.getId(), sent: false });
    }
    case 'calendarEvent': {
      const cal = CalendarApp.getCalendarById(CONFIG.calendarId);
      const start = new Date(body.start || '2027-01-13T10:00:00Z');
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      const ev = cal.createEvent('Volunteer session — DUMMY', start, end, {
        description: 'Dummy experiment. Themes/logistics only, never client material.\n' + text,
        location: 'The Lodge, 64 Pinner Road, Harrow',
      });
      return json_({ ok: true, eventId: ev.getId() });
    }
    case 'sheetAppend': {
      const sheet = SpreadsheetApp.openById(CONFIG.sheetId).getSheets()[0];
      sheet.appendRow(['Dummy entry', new Date().toISOString(), text]);
      return json_({ ok: true, rows: sheet.getLastRow() });
    }
    case 'driveList': {
      const files = DriveApp.getFolderById(CONFIG.folderId).getFiles();
      const names = [];
      while (files.hasNext() && names.length < 50) names.push(files.next().getName());
      return json_({ ok: true, files: names });
    }
    default:
      return json_({ ok: false, error: 'unknown action' });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
