import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { GOOGLE_FORM_CHECKING_NOTICE, NATIVE_FORM_CHECKING_NOTICE, normalizeFormConfig, normalizePublicDoc, publishConflict, rollbackDraftJson, sanitizeDoc, sanitizeHtml, validateLocked } from '../src/index.js';

function mockEnv() {
  const docs = new Map([['page:index', { kind:'page', id:'index', draft_json:'{"slug":"index","title":"Draft"}', published_json:'{"slug":"index","title":"Published","blocks":[{"id":"index-block-1","type":"richText","html":"<section>Old</section>","locked":false},{"id":"index-block-1735000000000","type":"richText","html":"<h2>New section</h2><p>Added in the CMS.</p>","locked":false,"reviewStatus":"needs-approval"}]}', locked_json:'{"blocks":[]}', draft_rev:1, published_rev:1, updated_at:'2026-12-26T00:00:00Z', updated_by:'seed' }]]);
  const stmt = (sql, args=[]) => ({ sql, args, bind(...a){ return stmt(sql,a); },
    async first(){ if (sql.includes('FROM documents')) return docs.get(`${args[0]}:${args[1]}`) || null;
      if (sql.includes('FROM media')) return { r2_key:'media/x.png', content_type:'image/png', alt:'A photo' }; return null; },
    async all(){ return { results: [] }; }, async run(){ return {}; } });
  return { DB: { prepare: sql => stmt(sql), batch: async s => { for (const x of s) await x.run(); } },
           MEDIA: { get: async () => ({ body: new Uint8Array([1,2,3]) }), put: async()=>{}, delete: async()=>{} } };
}
test('sanitize strips script, handlers, javascript urls', () => {
  const out = sanitizeHtml('<p onclick="x()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>');
  assert.equal(out.includes('script'), false); assert.equal(out.includes('onclick'), false); assert.equal(out.includes('javascript:'), false);
});
test('locked safeguarding block change rejected', () => {
  const locked = { title:'T', h1:'H', blocks:[{id:'b1',type:'crisis',html:'<p>116 123</p>'}] };
  assert.ok(validateLocked('page', { title:'T', h1:'H', blocks:[{id:'b1',type:'crisis',html:'<p>changed</p>',locked:true}], media:[] }, locked).length);
  assert.equal(validateLocked('page', { title:'T', h1:'H', blocks:[{id:'b1',type:'crisis',html:'<p>116 123</p>',locked:true}], media:[] }, locked).length, 0);
});
test('site locked: safeguarding nav + form notice enforced', () => {
  const locked = { formFields:{contact:[{name:'consent',locked:true}]}, lockedNotices:{contact:'notice'}, languageNotices:{ro:'ro-notice'} };
  const bad = { navigation:[{href:'index.html'}], forms:{contact:{lockedNotice:'changed',fields:[{name:'consent',locked:true}]}}, languages:[{code:'ro',lockedNotice:'x'}] };
  assert.ok(validateLocked('site', bad, locked).length >= 3);
});
test('public page serves published only, admin requires auth', async () => {
  const env = mockEnv();
  const pub = await worker.fetch(new Request('https://api.example/api/public/page/index', { headers:{ Origin:'https://bcs-charity.github.io' } }), env);
  assert.equal(pub.status, 200);
  // A publish must be visible on the very next public read: no HTTP cache
  // may serve the pre-publish document (new section looked missing).
  assert.equal(pub.headers.get('Cache-Control'), 'no-store');
  const pubDoc = (await pub.json()).doc;
  assert.equal(pubDoc.title, 'Published');
  assert.equal(pubDoc.blocks.length, 2);
  assert.equal(pubDoc.blocks[1].id, 'index-block-1735000000000');
  assert.match(pubDoc.blocks[1].html, /New section/);
  const missing = await worker.fetch(new Request('https://api.example/api/public/page/nope'), env);
  assert.equal(missing.status, 404);
  const admin = await worker.fetch(new Request('https://api.example/api/admin/state'), env);
  assert.equal(admin.status, 401);
});
test('public media served with immutable cache', async () => {
  const res = await worker.fetch(new Request('https://api.example/media/abc'), mockEnv());
  assert.equal(res.status, 200); assert.match(res.headers.get('Cache-Control'), /immutable/);
});

test('rollback preserves unpublished draft, follows rollback when draft==published', () => {
  assert.equal(rollbackDraftJson({ draft_json: '{"wip":1}', published_json: '{"marker":1}' }, '{"clean":1}'), '{"wip":1}');
  assert.equal(rollbackDraftJson({ draft_json: '{"marker":1}', published_json: '{"marker":1}' }, '{"clean":1}'), '{"clean":1}');
});
test('publish conflict only when base draft rev is stale', () => {
  assert.equal(publishConflict({ draft_rev: 4 }, 3), true);
  assert.equal(publishConflict({ draft_rev: 4 }, 4), false);
  assert.equal(publishConflict({ draft_rev: 4 }, undefined), false);
});

test('legacy Christmas asset purged from CMS docs', () => {
  const out = sanitizeDoc({ blocks:[{ html:'<img src="assets/christmas-robins.jpg">' }], media:[{ src:'https://new.bereavementcareandsupport.co.uk/assets/img/live-Christmas-Card-large-1024x576.jpg' }] });
  assert.equal(JSON.stringify(out).includes('assets/christmas-robins.jpg'), false);
  assert.equal(JSON.stringify(out).includes('live-Christmas-Card-large'), false);
  assert.match(JSON.stringify(out), /christmas-card-robins\.jpg/);
});

test('homepage public doc puts language wheel after hero and uses accepted glass-heart image', () => {
  const out = normalizePublicDoc({ slug:'index', blocks:[
    { id:'hero', type:'hero', html:'<img src="https://new.bereavementcareandsupport.co.uk/assets/img/original-hands-heart.jpg">' },
    { id:'journey', type:'richText', html:'<p>Start</p>' },
    { id:'languages', type:'languageGrid', html:'<p>Languages</p>' },
  ], media:[{ src:'hands-heart-original.jpg', alt:'Hands holding a small heart up to the sunset over the sea' }] }, 'index');
  assert.deepEqual(out.blocks.map(b => b.id), ['hero','languages','journey']);
  assert.match(out.blocks[0].html, /hands-heart-glass\.webp/);
  assert.doesNotMatch(out.blocks[0].html, /hands-heart-original|original-hands-heart/);
  assert.equal(out.media[0].src, 'hands-heart-glass.webp');
  assert.match(out.media[0].alt, /translucent amber heart/);
});

test('homepage seasonal Christmas and same-day callback blocks are filtered', () => {
  const out = normalizePublicDoc({ slug:'index', blocks:[
    { id:'hero', type:'hero', html:'<p>Hero</p>' },
    { id:'xmas', type:'richText', html:'<h2>Grief at Christmas</h2>' },
    { id:'seasonal', type:'richText', html:'<h2>Other support over the Christmas period</h2><p>We will endeavour to return your call the same day.</p>' },
    { id:'keep', type:'richText', html:'<p>Start where you are</p>' },
  ], media:[] }, 'index');
  assert.deepEqual(out.blocks.map(b => b.id), ['hero','keep']);
});

test('drop-in map stale embed and two-venue link rewritten to six-venue route', () => {
  const out = normalizePublicDoc({ slug:'drop-in-support-groups', blocks:[
    { id:'map', type:'richText', html:'<div data-map-embed data-map-title="Map: all 6 drop-in venues" data-map-src="https://www.google.com/maps?q=Harrow%2C+London&amp;output=embed"></div><a data-map-all-link href="https://www.google.com/maps/dir/?api=1&amp;origin=Hartley%20Hall%2C%20Mill%20Hill%20NW7%202JA&amp;destination=Holy%20Trinity%20Church%2C%20Wealdstone%20HA3%205QX">Open all 6 venues in Google Maps</a>' },
  ], media:[] }, 'drop-in-support-groups');
  const html = out.blocks[0].html;
  assert.doesNotMatch(html, /maps\?q=Harrow/);
  assert.match(html, /saddr=Hartley%20Hall/);
  assert.match(html, /waypoints=/);
  assert.match(html, /Open route visiting all 6 venues in Google Maps/);
  assert.equal((html.match(/HA3%205QX/g) || []).length >= 2, true);
});

test('drop-in day filter chips restored after button sanitising', () => {
  const out = normalizePublicDoc({ slug:'drop-in-support-groups', blocks:[{ id:'b', type:'richText', html:'<div data-group-map><div class="bc-map-chips" role="group" aria-label="Filter groups by day"><button type="button" data-map-day="Mon">Monday</button></div></div>' }] }, 'drop-in-support-groups');
  for (const day of ['all','Mon','Tue','Thu','Fri']) assert.ok(out.blocks[0].html.includes(`data-map-day="${day}"`), day);
});

test('book price stale £20 corrected and missing £25 restored', () => {
  const stale = normalizePublicDoc({ slug:'news', blocks:[{ id:'book', type:'richText', html:'<div class="bc-book-card"><h3>BEREAVEMENT CARE Story of the Harrow Charity 1980 ....</h3><p>Available for £20</p><a href="https://shop.ingramspark.com/b/084">Buy Now</a></div><p>Tickets £20</p>' }], media:[] }, 'news');
  assert.match(stale.blocks[0].html, /Available for £25/);
  assert.doesNotMatch(stale.blocks[0].html, /Available for £20/);
  assert.match(stale.blocks[0].html, /Tickets £20/);
  const missing = sanitizeDoc({ blocks:[{ html:'<p>Spencer, John A</p><p><a href="https://shop.ingramspark.com/b/084">Buy Now</a></p>' }] });
  assert.match(missing.blocks[0].html, /<p class="bc-book-price">Available for £25<\/p><p><a /);
});

test('Winston merger wording checked and stale link rewritten', () => {
  const out = normalizePublicDoc({ slug:'resources', blocks:[{ id:'r', type:'richText', html:'<a href="https://www.winstonswish.org/">Winston’s Wish — support for bereaved children and young people</a>' }], media:[] }, 'resources');
  assert.match(out.blocks[0].html, /Winston’s Wish is now part of Child Bereavement UK/);
  assert.match(out.blocks[0].html, /childbereavementuk\.org/);
  assert.doesNotMatch(out.blocks[0].html, /winstonswish\.org/);
});

test('native forms canonicalised from stale simulated/wrong copies', () => {
  const stale = { slug:'index', blocks:[], forms:[{ id:'contact', mode:'simulated', endpoint:null, googleFormUrl:'https://docs.google.com/forms/d/e/WRONG/viewform', proofPending:false, lockedNotice:'Demonstration version: this form does not send anything yet.', introHtml:'<p class="sim-demo-note">Demonstration version: this form does not send anything yet.</p>', fields:[] }] };
  const out = normalizePublicDoc(stale, 'index');
  assert.equal(out.forms[0].mode, 'native');
  assert.equal(out.forms[0].googleFormUrl, 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform');
  assert.equal(out.forms[0].proofPending, true);
  assert.equal(out.forms[0].lockedNotice, NATIVE_FORM_CHECKING_NOTICE);
  assert.doesNotMatch(out.forms[0].introHtml, /does not send anything yet/);
  const site = sanitizeDoc({ forms:{ referral:{ mode:'simulated', googleFormUrl:null, fields:[] }, volunteer:{ mode:'google-form-embed', googleFormUrl:'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform', fields:[] } } });
  assert.equal(site.forms.referral.googleFormUrl, 'https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform');
  assert.equal(site.forms.volunteer.mode, 'simulated');
  assert.equal(site.forms.volunteer.googleFormUrl, null);
  assert.equal(normalizeFormConfig({ id:'training', mode:'simulated' }).googleFormUrl, 'https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform');
  assert.equal(normalizeFormConfig({ id:'feedback', mode:'simulated' }).googleFormUrl, 'https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform');
});
test('routed form checking notice passes legacy locked registry', () => {
  const locked = { formFields:{contact:[]}, lockedNotices:{contact:'Demonstration version: this form does not send anything yet.'}, languageNotices:{} };
  const doc = { navigation:[{href:'safeguarding-policies.html'}], forms:{contact:{lockedNotice:GOOGLE_FORM_CHECKING_NOTICE,fields:[]}}, languages:[] };
  assert.equal(validateLocked('site', doc, locked).length, 0);
});

test('safe buttons kept, dangerous button attrs stripped', () => {
  const out = sanitizeHtml('<button type="submit" class="bcs-wiz-choice" data-wiz-choice="grieving" onclick="x()" formaction="https://evil.example">Me</button>');
  assert.match(out, /<button type="button" class="bcs-wiz-choice" data-wiz-choice="grieving">Me<\/button>/);
  assert.doesNotMatch(out, /onclick|formaction|evil/);
});

test('stripped Get help wizard choices restored', () => {
  const stripped = '<section><div class="bcs-wiz" data-wizard="get-help"><p>Step 1 of 3</p><section data-wiz-step="1"><h2>Who is this for?</h2></section></div><p class="bcs-wiz-note">note</p></section>';
  const out = sanitizeDoc({ blocks:[{ html: stripped }] });
  assert.equal((out.blocks[0].html.match(/data-wiz-choice=/g) || []).length, 6);
  assert.match(out.blocks[0].html, /data-wiz-back/);
  assert.match(out.blocks[0].html, /data-wiz-again/);
  assert.match(out.blocks[0].html, /bcs-wiz-note/);
});
