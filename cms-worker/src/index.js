/* BCS improved-twin CMS API. Separate from bcs-possible2-api (dummy data).
   Public: published content + media only. Admin: Google ID token verified
   server-side, Jon/Dave allowlist. Drafts/publish/history/audit in D1,
   media bytes in R2. Locked safeguarding/crisis content enforced here,
   not just in the editor UI. */
const GOOGLE_CLIENT_ID = "117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com";
const ALLOWED_EMAILS = new Set(["jlscott.uk@gmail.com", "davescott121@gmail.com", "davescott@bereavementcareandsupport.co.uk"]);
const ALLOWED_ORIGINS = new Set(["https://bcs-charity.github.io", "https://new.bereavementcareandsupport.co.uk", "https://bereavementcareandsupport.co.uk"]);
const MAX_JSON = 2_000_000, MAX_MEDIA = 5_000_000;
const KINDS = new Set(["page", "site"]);

const b64u = x => { x = x.replace(/-/g, "+").replace(/_/g, "/"); while (x.length % 4) x += "="; return Uint8Array.from(atob(x), c => c.charCodeAt(0)); };
let jwksCache = null, jwksAt = 0;
export async function verifyGoogle(req, fetchFn = fetch) {
  const h = req.headers.get("Authorization") || "";
  if (!h.startsWith("Bearer ")) return null;
  const parts = h.slice(7).split("."); if (parts.length !== 3) return null;
  let head, pay;
  try { head = JSON.parse(new TextDecoder().decode(b64u(parts[0]))); pay = JSON.parse(new TextDecoder().decode(b64u(parts[1]))); } catch { return null; }
  if (head.alg !== "RS256" || pay.aud !== GOOGLE_CLIENT_ID || !["accounts.google.com", "https://accounts.google.com"].includes(pay.iss)) return null;
  if (!pay.exp || pay.exp * 1000 < Date.now() || pay.email_verified !== true || !ALLOWED_EMAILS.has(String(pay.email || "").toLowerCase())) return null;
  if (!jwksCache || Date.now() - jwksAt > 3600000) { const r = await fetchFn("https://www.googleapis.com/oauth2/v3/certs"); if (!r.ok) return null; jwksCache = await r.json(); jwksAt = Date.now(); }
  const jwk = (jwksCache.keys || []).find(k => k.kid === head.kid); if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  return ok ? pay : null;
}

export function sanitizeHtml(html) {
  return String(html ?? "")
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|base|form|input|textarea|select)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|base|form|input|textarea|select)\b[^>]*\/?>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/<button\b([^>]*)>/gi, (m, attrs) => {
      const keep = [...String(attrs).matchAll(/\s(class|id|title|data-[a-z-]+|aria-[a-z-]+)\s*=\s*("[^"]*"|'[^']*')/gi)]
        .map(a => ` ${a[1]}=${a[2]}`).join("");
      const flags = /\sdisabled\b/i.test(attrs) ? " disabled" : "";
      return `<button type="button"${keep}${flags}>`;
    })
    .replace(/\s(href|src|xlink:href)\s*=\s*("|\')\s*(javascript|data:text\/html|vbscript):[^"\']*\2/gi, " $1=\"#\"")
    .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, (m, q) => /expression|javascript:|url\s*\(/i.test(q) ? "" : m);
}
export function rewriteChristmasAsset(value) {
  return String(value ?? "")
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/(?:img\/)?christmas-robins\.jpg/gi, "christmas-card-robins.jpg")
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?christmas-robins\.jpg/gi, "christmas-card-robins.jpg")
    .replace(/https?:\/\/[^"'\s]*live-Christmas-Card-large[^"'\s]*/gi, "christmas-card-robins.jpg");
}
const DROP_IN_VENUES = [
  "Hartley Hall, Flower Lane, Mill Hill, London NW7 2JA",
  "Holy Trinity Church, Gateway Close, Northwood HA6 2RP",
  "Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon UB10 9LS",
  "St Giles Church Hall, 1 High Road, Ickenham UB10 8LE",
  "St Margaret's Church, Windsor Street, Uxbridge UB8 1AB",
  "Holy Trinity Church, High Street, Wealdstone HA3 5QX",
];
const dropInEmbed = "https://www.google.com/maps?saddr=" + encodeURIComponent(DROP_IN_VENUES[0]) +
  "&amp;daddr=" + DROP_IN_VENUES.slice(1).map(encodeURIComponent).join("+to:") + "&amp;output=embed";
const dropInRoute = "https://www.google.com/maps/dir/?api=1&amp;origin=" + encodeURIComponent(DROP_IN_VENUES[0]) +
  "&amp;destination=" + encodeURIComponent(DROP_IN_VENUES[DROP_IN_VENUES.length - 1]) +
  "&amp;waypoints=" + DROP_IN_VENUES.slice(1, -1).map(encodeURIComponent).join("%7C");
const DROP_IN_DAY_CHIPS = '<button type="button" data-map-day="all" aria-pressed="true">All days</button>' +
  '<button type="button" data-map-day="Mon" aria-pressed="false">Monday</button>' +
  '<button type="button" data-map-day="Tue" aria-pressed="false">Tuesday</button>' +
  '<button type="button" data-map-day="Thu" aria-pressed="false">Thursday</button>' +
  '<button type="button" data-map-day="Fri" aria-pressed="false">Friday</button>';
const CANONICAL_WIZARDS = {"get-help": "<div class=\"bcs-wiz\" data-wizard=\"get-help\">\n<p class=\"bcs-wiz-meta\"><span class=\"bcs-wiz-kicker\">Get help in 3 taps</span><span data-wiz-step-label=\"\"><strong>Step 1 of 3</strong></span></p>\n<div class=\"bcs-wiz-track\" data-wiz-track=\"\" role=\"progressbar\" aria-label=\"Your progress\" aria-valuemin=\"1\" aria-valuemax=\"3\" aria-valuenow=\"1\"><div class=\"bcs-wiz-bar\" data-wiz-bar=\"\"></div></div>\n<section data-wiz-step=\"1\">\n<h3 tabindex=\"-1\">Who is this help for?</h3>\n<p>Choose the one that fits you best. You can change your mind at any point.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"grieving\"><strong>I am grieving</strong><span>Someone close to me has died and I would like support for myself.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"supporting\"><strong>I am supporting someone who is grieving</strong><span>A partner, friend, family member or neighbour is bereaved and I want to help them.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"professional\"><strong>I am a professional</strong><span>I work with bereaved people, for example in a school, a GP practice, a hospital or a care setting.</span></button>\n</section>\n<section data-wiz-step=\"2\">\n<h3 tabindex=\"-1\">What do you need now?</h3>\n<p>Choose the one that sounds most helpful today. You can always come back and choose another.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"talk\"><strong>Talk to someone</strong><span>One to one support, in person or by phone, at your own pace.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"group\"><strong>Come to a drop-in group</strong><span>Meet other bereaved people locally, with trained support on hand.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"child\"><strong>Help for a child or young person</strong><span>Support for children and young people who have lost someone close.</span></button>\n</section>\n<section data-wiz-step=\"3\">\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"grieving-talk\">\n<h3 tabindex=\"-1\">Talk to someone, one to one</h3>\n<p>A trained volunteer listener can visit you at home or somewhere you feel comfortable, or talk by phone. It is free, confidential, and there is no waiting-list pressure to be ready before you call.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"bereavement-support-1.html\">About one to one support</a></p>\n<p>Prefer to phone? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm. Outside those hours, leave a message and someone will call you back.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"grieving-group\">\n<h3 tabindex=\"-1\">Come to a drop-in group</h3>\n<p>Our friendly groups meet across Harrow and Hillingdon. Just turn up \u2014 no booking needed \u2014 and a bereavement visitor is there if you would like a private chat.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"drop-in-support-groups.html\">Find a drop-in group</a> <a href=\"contact-us-1.html\">Contact us first</a></p>\n<p>Questions before you travel? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"grieving-child\">\n<h3 tabindex=\"-1\">Help for a child or young person</h3>\n<p>Our specially trained Children\u2019s Visitors support children and young people aged 5\u201318, often at school or at home, with all the right safety checks in place.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"children-and-young-people.html\">Children &amp; Young People</a> <a href=\"childrens-visitors-1.html\">About Children\u2019s Visitors</a></p>\n<p>To talk it through first, call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"supporting-talk\">\n<h3 tabindex=\"-1\">Talk through how to help them</h3>\n<p>You do not have to find the perfect words. Call us and we will talk through what might help, and \u2014 with their permission \u2014 how they can be referred for one to one support.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"visits-and-referrals.html\">Visits and referrals</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"supporting-group\">\n<h3 tabindex=\"-1\">A group they can just turn up to</h3>\n<p>Drop-in groups need no booking and no referral, which can make a first step easier. You can share the day and venue that suits them best.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"drop-in-support-groups.html\">Find a drop-in group</a> <a href=\"contact-us-1.html\">Ask us for advice</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"supporting-child\">\n<h3 tabindex=\"-1\">Help for a bereaved child or young person</h3>\n<p>Our Children\u2019s Visiting Group supports children and young people aged 5\u201318, often at school or at home. A parent or carer\u2019s permission is always needed first.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"children-and-young-people.html\">Children &amp; Young People</a> <a href=\"childrens-visitors-1.html\">About Children\u2019s Visitors</a></p>\n<p>To talk it through, call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"professional-talk\">\n<h3 tabindex=\"-1\">Refer, or talk to us first</h3>\n<p>With the person\u2019s permission, you can refer them for visiting support. If you are not sure whether we are the right service, call us and we will talk it through.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"visits-and-referrals.html\">Visits and referrals</a> <a href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"training.html\">Training for professionals</a></p>\n<p>Office: <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"professional-group\">\n<h3 tabindex=\"-1\">Signpost to a drop-in group</h3>\n<p>Our groups across Harrow and Hillingdon are free, need no booking or referral, and welcome people whenever they feel ready \u2014 recent loss or long ago.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"drop-in-support-groups.html\">Find a drop-in group</a> <a href=\"contact-us-1.html\">Contact us</a></p>\n<p>Office: <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"professional-child\">\n<h3 tabindex=\"-1\">Support for children in your setting</h3>\n<p>Our Children\u2019s Visitors work with bereaved children and young people aged 5\u201318, often in school, always with parent or carer permission and full safety checks.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"children-and-young-people.html\">Children &amp; Young People</a> <a href=\"childrens-visitors-1.html\">About Children\u2019s Visitors</a> <a href=\"https://www.childbereavementuk.org/managing-bereavement-a-guide-for-primary-schools\" target=\"_blank\" rel=\"noopener noreferrer\" data-external=\"true\">Free guide for schools from Child Bereavement UK<span class=\"sr-only\"> (opens in a new tab)</span></a></p>\n<p>Office: <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n</section>\n<div class=\"bcs-wiz-nav\">\n<button type=\"button\" data-wiz-back=\"\" hidden=\"\">\u2190 Back</button>\n<button type=\"button\" data-wiz-again=\"\">Start again</button>\n</div>\n<p class=\"bcs-wiz-note\">Nothing you tap here is sent anywhere. Need someone now? Samaritans <a href=\"tel:116123\">116 123</a> (24 hours).</p>\n</div>", "join": "<div class=\"bcs-wiz\" data-wizard=\"join\">\n<p class=\"bcs-wiz-meta\"><span class=\"bcs-wiz-kicker\">Join us in 3 taps</span><span data-wiz-step-label=\"\"><strong>Step 1 of 3</strong></span></p>\n<div class=\"bcs-wiz-track\" data-wiz-track=\"\" role=\"progressbar\" aria-label=\"Your progress\" aria-valuemin=\"1\" aria-valuemax=\"3\" aria-valuenow=\"1\"><div class=\"bcs-wiz-bar\" data-wiz-bar=\"\"></div></div>\n<section data-wiz-step=\"1\">\n<h2 tabindex=\"-1\">Who are you?</h2>\n<p>Choose the one that fits best. You can always change your mind later.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"volunteer\"><strong>I want to volunteer</strong><span>Give my time or skills to support bereaved people, or help behind the scenes.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"donate\"><strong>I want to donate</strong><span>Make a gift, one off or regular, or in memory of someone.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"fundraise\"><strong>I want to fundraise</strong><span>Raise money with an event, a challenge, or a collection.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"business\"><strong>I am a business</strong><span>Support Bereavement Care as a company, through membership, a gift, or our team\u2019s skills.</span></button>\n</section>\n<section data-wiz-step=\"2\">\n<h3 tabindex=\"-1\">What would you like to give?</h3>\n<div data-wiz-group=\"volunteer\"><p>Volunteering \u2014 which sounds most like you? Full training is given to bereavement visitors.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"time\"><strong>Time</strong><span>Regular time as a bereavement visitor, at a drop-in group, or helping in the office.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"skills\"><strong>Skills</strong><span>Graphic design, admin, database work, driving, training, or another skill you can share.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"mix\"><strong>A mix</strong><span>Some time and some skills \u2014 whatever is most useful.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like to talk it through first. There is no pressure at all.</span></button>\n</div>\n<div data-wiz-group=\"donate\"><p>Donating \u2014 which kind of gift were you thinking of?</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"one-off\"><strong>A one-off gift</strong><span>A single donation, whenever you are ready.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"regular\"><strong>A regular gift</strong><span>A standing order or membership that helps us plan ahead.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"memory\"><strong>A gift in memory</strong><span>Remembering someone special by supporting others.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like to talk it through first.</span></button>\n</div>\n<div data-wiz-group=\"fundraise\"><p>Fundraising \u2014 what did you have in mind?</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"event\"><strong>An event or challenge</strong><span>A coffee morning, quiz, sponsored challenge, or your own idea.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"collection\"><strong>A collection</strong><span>A collecting tin, supermarket collection, or carol singing.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"committee\"><strong>Join the fundraising committee</strong><span>Help plan the events that keep our service running.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like some ideas first.</span></button>\n</div>\n<div data-wiz-group=\"business\"><p>Business support \u2014 which fits your company best?</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"corporate\"><strong>Corporate membership</strong><span>Become a Corporate Member of Bereavement Care.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"gift\"><strong>A gift or sponsorship</strong><span>A company donation or sponsoring an event.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"team-skills\"><strong>Our team\u2019s skills</strong><span>Staff time or professional skills for a small local charity.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like to talk it through first.</span></button>\n</div>\n</section>\n<section data-wiz-step=\"3\">\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"volunteer\">\n<h3 tabindex=\"-1\">Thank you \u2014 let\u2019s talk about volunteering</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">volunteering</strong>. The next step is a friendly conversation with our office \u2014 no commitment, and full training is given to bereavement visitors.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"mailto:admin@bereavementcareandsupport.co.uk?subject=%20Joining%20the%20Bereavement%20Care%20team.\">Email us about joining the team</a> <a href=\"training.html\">About our training</a> </p>\n<p>Prefer to talk first? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm. Outside those hours, leave a message and we will get back to you.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"donate\">\n<h3 tabindex=\"-1\">Thank you for thinking of giving</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">a gift</strong>. Every donation helps keep our support free for bereaved people in Harrow and Hillingdon.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"you-can-donate-here-1.html\">You Can Donate Here</a> <a href=\"membership.html\">Regular giving and membership</a> <a href=\"our-donors.html\">Our donors</a></p>\n<p>Questions about a gift in memory or a standing order? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"fundraise\">\n<h3 tabindex=\"-1\">Thank you \u2014 let\u2019s make it happen</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">fundraising</strong>. From fish and chip supper quizzes to carol singing at Harrow on the Hill station, our fundraisers keep this service running.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"#fund-raising\">Fund-Raising at Bereavement Care</a> <a href=\"news.html\">Upcoming events</a> <a href=\"contact-us-1.html\">Tell us your idea</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"business\">\n<h3 tabindex=\"-1\">Thank you for supporting us as a business</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">business support</strong>. Corporate membership, a company gift, or your team\u2019s skills all make a real difference to a small local charity.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"membership.html\">Corporate membership</a> <a href=\"membership-1.html\">Membership forms</a> <a href=\"contact-us-1.html\">Go to Contact Us</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n</section>\n<div class=\"bcs-wiz-nav\">\n<button type=\"button\" data-wiz-back=\"\" hidden=\"\">\u2190 Back</button>\n<button type=\"button\" data-wiz-again=\"\">Start again</button>\n</div>\n<p class=\"bcs-wiz-note\">Nothing you tap here is sent anywhere. Prefer to talk to someone first? That is fine, there is no pressure at all \u2014 call <a href=\"tel:02084275720\">020 8427 5720</a> or email <a href=\"mailto:admin@bereavementcareandsupport.co.uk\">admin@bereavementcareandsupport.co.uk</a>. Office hours: Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>"};

/* Get help in 3 taps fault: sanitizeHtml stripped every stored <button>,
   so wizard Step 1 choices vanished in the CMS copy. Safe buttons are
   now kept; restore canonical wizard in copies already stripped. */
export function rewriteWizardButtons(value) {
  let out = String(value ?? "");
  for (const [name, canonical] of Object.entries(CANONICAL_WIZARDS)) {
    if (!out.includes(`data-wizard="${name}"`)) continue;
    const expected = (canonical.match(/data-wiz-choice=/g) || []).length;
    const present = (out.match(/data-wiz-choice=/g) || []).length;
    if (present >= expected && out.includes("data-wiz-back") && out.includes("data-wiz-again")) continue;
    const start = out.indexOf('<div class="bcs-wiz"');
    if (start < 0) continue;
    let depth = 0, end = -1;
    const re = /<div\b[^>]*>|<\/div>/g; re.lastIndex = start;
    let m;
    while ((m = re.exec(out))) { depth += m[0].startsWith("<div") ? 1 : -1; if (depth === 0) { end = re.lastIndex; break; } }
    if (end > start) out = out.slice(0, start) + canonical + out.slice(end);
  }
  return out;
}

export function rewriteDropInMap(value) {
  return String(value ?? "")
    // sanitizeHtml strips stored <button> elements; restore trusted chips.
    .replace(/(<div class="bc-map-chips"[^>]*>)[\s\S]*?(<\/div>)/gi, `$1${DROP_IN_DAY_CHIPS}$2`)
    .replace(/https:\/\/www\.google\.com\/maps\?q=Harrow%2C\+London(?:&amp;|&)output=embed/gi, dropInEmbed)
    .replace(/https:\/\/www\.google\.com\/maps\/dir\/\?api=1(?:&amp;|&)origin=Hartley%20Hall%2C%20Mill%20Hill%20NW7%202JA(?:&amp;|&)destination=Holy%20Trinity%20Church%2C%20Wealdstone%20HA3%205QX/gi, dropInRoute)
    .replace(/Map: all 6 drop-in venues/g, "Map: route visiting all 6 drop-in venues")
    .replace(/Open all 6 venues in Google Maps/g, "Open route visiting all 6 venues in Google Maps");
}

/* Dave confirmed book price £25, not £20. Targeted IngramSpark book-card
   guard: correct stale £20 and restore missing price line. */
export function rewriteBookPrice(value) {
  const text = String(value ?? "");
  if (!/shop\.ingramspark\.com|BEREAVEMENT CARE Story of the Harrow Charity/i.test(text)) return text;
  let out = text
    .replace(/(Available for\s*)(?:£|&pound;|&#0*163;|&#x0*a3;)\s*20(?:\.00)?\b/gi, "$1£25")
    .replace(/(Available for\s*)20\s+pounds\b/gi, "$1£25")
    .replace(/<p([^>]*)>\s*(?:£|&pound;|&#0*163;)\s*20(?:\.00)?\s*<\/p>(?=[\s\S]{0,600}?shop\.ingramspark\.com)/gi,
      "<p$1>Available for £25</p>");
  out = out.replace(/(<p[^>]*>\s*)?(<a\b[^>]*href=(["'])[^"']*shop\.ingramspark\.com[^"']*\3[^>]*>)/gi,
    (match, wrap, anchor, _q, offset, whole) =>
      /Available for £25/.test(whole.slice(Math.max(0, offset - 350), offset))
        ? match
        : `<p class="bc-book-price">Available for £25</p>${wrap || ""}${anchor}`);
  return out;
}

/* Checked merger wording: Winston’s Wish is now part of Child Bereavement UK. */
export function rewriteWinstonWording(value) {
  return String(value ?? "")
    .replace(/<a([^>]*?)href=(["'])https?:\/\/(?:www\.)?winstonswish\.org\/?\2([^>]*)>Winston[’']s Wish — support for bereaved children and young people<\/a>/gi,
      '<a$1href="https://www.childbereavementuk.org/"$3>Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people</a>')
    .replace(/<a([^>]*?)href=(["'])https?:\/\/(?:www\.)?winstonswish\.org\/?\2([^>]*)><strong>Winston[’']s Wish<\/strong>/gi,
      '<a$1href="https://www.childbereavementuk.org/"$3><strong>Winston’s Wish is now part of Child Bereavement UK</strong>')
    .replace(/<strong>Winston[’']s Wish<\/strong>(<span>support for bereaved children and young people<\/span>)/g,
      '<strong>Winston’s Wish is now part of Child Bereavement UK</strong>$1')
    .replace(/Winston[’']s Wish — support for bereaved children and young people/g,
      "Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people");
}

export const NATIVE_FORM_CHECKING_NOTICE = "Checking version: this native Bereavement Care form is not yet proved end to end. Please do not rely on it for urgent or time-sensitive messages; call 020 8427 5720 or email admin@bereavementcareandsupport.co.uk. Your answers are sent only when you press Submit and see a confirmation reference.";
export const GOOGLE_FORM_CHECKING_NOTICE = NATIVE_FORM_CHECKING_NOTICE;
export const GOOGLE_FORM_ROUTES = {
  contact: { label: "Contact form", url: "https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform" },
  referral: { label: "Child referral form", url: "https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform" },
  feedback: { label: "Feedback form", url: "https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform" },
  training: { label: "Training enquiry form", url: "https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform" },
};
/* Four forms render natively; charity Google Forms are fallback links only
   until the Apps Script endpoint and admin inbox arrival are proved.
   Canonicalise stale D1/local/CMS copies at sanitise/public/admin
   boundaries; drafts in D1 are not rewritten by reads. Volunteer and
   membership have no rendered form config and stay simulated. */
export function normalizeFormConfig(form) {
  if (!form || typeof form !== "object") return form;
  const route = GOOGLE_FORM_ROUTES[form.id];
  if (!route) return { ...form, mode: "simulated", endpoint: null, googleFormUrl: null, proofPending: false };
  const stripStaleDemoNote = html => typeof html === "string"
    ? html.replace(/<p[^>]*class="[^"]*sim-demo-note[^"]*"[^>]*>[\s\S]*?<\/p>/gi, "").trim() : html;
  return { ...form, introHtml: stripStaleDemoNote(form.introHtml), closingHtml: stripStaleDemoNote(form.closingHtml),
    mode: "native", endpoint: null, googleFormUrl: route.url,
    googleFormLabel: route.label, proofPending: true, lockedNotice: NATIVE_FORM_CHECKING_NOTICE };
}
function routeFormsInDoc(doc) {
  if (!doc || typeof doc !== "object") return doc;
  if (Array.isArray(doc.forms)) doc.forms = doc.forms.map(normalizeFormConfig);
  else if (doc.forms && typeof doc.forms === "object") {
    doc.forms = Object.fromEntries(Object.entries(doc.forms).map(([id, form]) =>
      [id, normalizeFormConfig({ id, ...(form || {}) })]));
  }
  return doc;
}

export function normalizePublicDoc(doc, id) {
  const clean = sanitizeDoc(doc);
  if (id !== "index" || !clean || !Array.isArray(clean.blocks)) return clean;
  const blocks = clean.blocks
    .filter(block => !/Grief at Christmas|Other support over the Christmas period|return your call the same day/i.test(String(block?.html || "")))
    .map(block => block?.type === "hero" && typeof block.html === "string"
    ? { ...block, html: block.html
        .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/img\/original-hands-heart\.jpg/gi, "hands-heart-glass.webp")
        .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?hands-heart-original\.jpg/gi, "hands-heart-glass.webp")
        .replace(/alt="Hands holding a small heart up to the sunset over the sea"/gi, 'alt="A hand holding a translucent amber heart up to the sunset over the sea, above an open receiving hand"') }
    : block);
  const languageIndex = blocks.findIndex(block => block?.type === "languageGrid");
  if (languageIndex > 1) {
    const [language] = blocks.splice(languageIndex, 1);
    blocks.splice(1, 0, language);
  }
  const media = Array.isArray(clean.media) ? clean.media.map((item, index) => index === 0 && item && typeof item.src === "string"
    ? { ...item, src: item.src
        .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/img\/original-hands-heart\.jpg/gi, "hands-heart-glass.webp")
        .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?hands-heart-original\.jpg/gi, "hands-heart-glass.webp"),
        alt: item.alt === "Hands holding a small heart up to the sunset over the sea"
          ? "A hand holding a translucent amber heart up to the sunset over the sea, above an open receiving hand" : item.alt }
    : item) : clean.media;
  return { ...clean, blocks, media };
}
export function sanitizeDoc(value) {
  if (Array.isArray(value)) return value.map(sanitizeDoc);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = ["html", "introHtml", "closingHtml"].includes(k) && typeof v === "string" ? rewriteWizardButtons(rewriteWinstonWording(rewriteBookPrice(rewriteDropInMap(rewriteChristmasAsset(sanitizeHtml(v)))))) : typeof v === "string" ? rewriteWizardButtons(rewriteWinstonWording(rewriteBookPrice(rewriteDropInMap(rewriteChristmasAsset(v))))) : sanitizeDoc(v);
    if (GOOGLE_FORM_ROUTES[out.id] && (Array.isArray(out.fields) || "mode" in out || "lockedNotice" in out)) return normalizeFormConfig(out);
    return routeFormsInDoc(out);
  }
  return value;
}
/* locked: {title?,h1?,blocks:[{id,type,html}], formFields?, lockedNotices?} captured at seed. */
export function validateLocked(kind, doc, locked) {
  const problems = [];
  if (!locked) return problems;
  if (kind === "page") {
    if (locked.title !== undefined && doc.title !== locked.title) problems.push("Locked page title cannot change without approval.");
    if (locked.h1 !== undefined && doc.h1 !== locked.h1) problems.push("Locked page heading cannot change without approval.");
    for (const lb of locked.blocks || []) {
      const cur = (doc.blocks || []).find(b => b.id === lb.id);
      if (!cur || cur.html !== lb.html || cur.type !== lb.type || !cur.locked) problems.push(`Locked safeguarding/crisis section ${lb.id} cannot change without approval.`);
    }
    for (const m of doc.media || []) if (!String(m.alt || "").trim()) problems.push("Every image needs alt text.");
  }
  if (kind === "site") {
    const hrefs = (doc.navigation || []).flatMap(n => [n.href, ...((n.groups || []).flatMap(g => g.links.map(l => l[1])))]);
    if (!hrefs.includes("safeguarding-policies.html")) problems.push("Safeguarding must remain reachable from navigation.");
    for (const [formId, fields] of Object.entries(locked.formFields || {})) {
      const form = (doc.forms || {})[formId];
      if (!form) { problems.push(`Locked form ${formId} cannot be removed.`); continue; }
      const noticeOk = GOOGLE_FORM_ROUTES[formId]
        ? [NATIVE_FORM_CHECKING_NOTICE, "Demonstration version: this form does not send anything yet."].includes(form.lockedNotice)
        : form.lockedNotice === (locked.lockedNotices || {})[formId];
      if (!noticeOk) problems.push(`Locked consent/privacy notice on form ${formId} cannot change without approval.`);
      for (const lf of fields) {
        const cur = (form.fields || []).find(f => f.name === lf.name);
        if (!cur || JSON.stringify(cur) !== JSON.stringify(lf)) problems.push(`Locked field ${lf.name} on form ${formId} cannot change without approval.`);
      }
    }
    for (const lang of doc.languages || []) {
      const want = (locked.languageNotices || {})[lang.code];
      if (want !== undefined && lang.lockedNotice !== want) problems.push(`Locked language notice (${lang.code}) cannot change without approval.`);
    }
  }
  return problems;
}

export function rollbackDraftJson(row, targetJson) {
  return row.draft_json === row.published_json ? targetJson : row.draft_json;
}
export function publishConflict(row, baseDraftRev) {
  return baseDraftRev !== undefined && Number.isFinite(Number(baseDraftRev)) && Number(baseDraftRev) !== row.draft_rev;
}
function cors(req) {
  const origin = req.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ? origin : "https://bcs-charity.github.io";
  return { "Access-Control-Allow-Origin": allow, "Access-Control-Allow-Methods": "GET,PUT,POST,PATCH,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, If-Match, X-Filename, X-Alt", "Vary": "Origin" };
}
const json = (req, obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...cors(req), ...extra } });
const err = (req, status, code, message) => json(req, { ok: false, code, message }, status);
const now = () => new Date().toISOString();
const auditStmt = (env, actor, action, target, detail) =>
  env.DB.prepare("INSERT INTO audit(id,at,actor,action,target,detail) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(), now(), actor, action, target, detail);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    try {
      /* ---- public: published only ---- */
      let m = path.match(/^\/api\/public\/(page|site)(?:\/([\w-]+))?$/);
      if (m && req.method === "GET") {
        const kind = m[1], id = kind === "site" ? "site" : m[2];
        if (!id) return err(req, 400, "BAD_ID", "Page slug required.");
        const row = await env.DB.prepare("SELECT published_json,published_rev,updated_at FROM documents WHERE kind=? AND id=?").bind(kind, id).first();
        if (!row) return err(req, 404, "NOT_FOUND", "No published content; use bundled fallback.");
        // no-store, deliberately: with max-age/stale-while-revalidate the
        // public page opened straight after publishing rendered the
        // pre-publish document, so a newly added section looked missing
        // even though publish/history on the server were correct. These
        // documents are small and publishes must be visible immediately;
        // the prerendered bundled page is the offline fallback.
        return json(req, { ok: true, kind, id, rev: row.published_rev, updatedAt: row.updated_at, doc: normalizePublicDoc(JSON.parse(row.published_json), id) }, 200,
          { "Cache-Control": "no-store", ETag: `"${kind}-${id}-${row.published_rev}"` });
      }
      m = path.match(/^\/media\/([\w-]+)$/);
      if (m && req.method === "GET") {
        const meta = await env.DB.prepare("SELECT r2_key,content_type,alt FROM media WHERE id=? AND deleted_at IS NULL").bind(m[1]).first();
        if (!meta) return err(req, 404, "NOT_FOUND", "Media not found.");
        const obj = await env.MEDIA.get(meta.r2_key);
        if (!obj) return err(req, 404, "NOT_FOUND", "Media bytes missing.");
        return new Response(obj.body, { headers: { "Content-Type": meta.content_type, "Cache-Control": "public, max-age=31536000, immutable", "X-Alt-Text": encodeURIComponent(meta.alt || ""), ...cors(req) } });
      }
      if (path === "/api/health" && req.method === "GET") return json(req, { ok: true, service: "bcs-improved-cms-api" });

      /* ---- admin: verified allowlist ---- */
      const user = await verifyGoogle(req);
      if (!user) return err(req, 401, "AUTH_REQUIRED", "Sign in with an approved Google account.");
      const actor = String(user.email).toLowerCase();
      if (path === "/api/auth/me" && req.method === "GET") return json(req, { ok: true, email: actor });

      if (path === "/api/admin/state" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT kind,id,draft_json,published_json,draft_rev,published_rev,updated_at,updated_by FROM documents ORDER BY kind,id").all();
        const media = await env.DB.prepare("SELECT id,name,alt,focal_x,focal_y,crop,added_at,added_by FROM media WHERE deleted_at IS NULL ORDER BY added_at DESC").all();
        const audit = await env.DB.prepare("SELECT at,actor,action,target,detail FROM audit ORDER BY at DESC LIMIT 100").all();
        return json(req, { ok: true, documents: results.map(r => ({ kind: r.kind, id: r.id, draft: normalizePublicDoc(JSON.parse(r.draft_json), r.id), published: normalizePublicDoc(JSON.parse(r.published_json), r.id), draftRev: r.draft_rev, publishedRev: r.published_rev, updatedAt: r.updated_at, updatedBy: r.updated_by })),
          media: media.results.map(x => ({ id: x.id, name: x.name, src: `${url.origin}/media/${x.id}`, alt: x.alt, focalX: x.focal_x, focalY: x.focal_y, crop: x.crop, addedAt: x.added_at })),
          audit: audit.results });
      }

      m = path.match(/^\/api\/admin\/(page|site)(?:\/([\w-]+))?\/(draft|publish|history|rollback)$/);
      if (m) {
        const kind = m[1], id = kind === "site" ? "site" : m[2], action = m[3];
        if (!KINDS.has(kind) || !id) return err(req, 400, "BAD_ID", "Document id required.");
        const row = await env.DB.prepare("SELECT * FROM documents WHERE kind=? AND id=?").bind(kind, id).first();
        if (!row) return err(req, 404, "NOT_FOUND", "Unknown document; seed first.");
        const locked = row.locked_json ? JSON.parse(row.locked_json) : null;

        if (action === "history" && req.method === "GET") {
          const { results } = await env.DB.prepare("SELECT id,rev,actor,action,created_at FROM revisions WHERE kind=? AND doc_id=? ORDER BY rev DESC LIMIT 50").bind(kind, id).all();
          return json(req, { ok: true, history: results });
        }
        const raw = await req.text();
        if (raw.length > MAX_JSON) return err(req, 413, "TOO_LARGE", "Document too large.");
        let body = {}; try { body = raw ? JSON.parse(raw) : {}; } catch { return err(req, 400, "BAD_JSON", "Body must be JSON."); }

        if (action === "draft" && req.method === "PUT") {
          const ifMatch = Number(req.headers.get("If-Match") || body.baseRev);
          if (Number.isFinite(ifMatch) && ifMatch !== row.draft_rev)
            return json(req, { ok: false, code: "CONFLICT", message: "Someone else saved a newer draft. Reload before saving.", draftRev: row.draft_rev, updatedBy: row.updated_by, updatedAt: row.updated_at }, 409);
          const doc = sanitizeDoc(body.doc);
          const problems = validateLocked(kind, doc, locked);
          if (problems.length) return err(req, 422, "LOCKED", problems.join(" "));
          const rev = row.draft_rev + 1;
          await env.DB.batch([
            env.DB.prepare("UPDATE documents SET draft_json=?,draft_rev=?,updated_at=?,updated_by=? WHERE kind=? AND id=? AND draft_rev=?").bind(JSON.stringify(doc), rev, now(), actor, kind, id, row.draft_rev),
            auditStmt(env, actor, "draft-saved", `${kind}:${id}`, `Draft rev ${rev}`),
          ]);
          return json(req, { ok: true, draftRev: rev, updatedAt: now() });
        }
        if (action === "publish" && req.method === "POST") {
          if (publishConflict(row, body.baseDraftRev))
            return json(req, { ok: false, code: "CONFLICT", message: "Someone else saved a newer draft. Reload before publishing.", draftRev: row.draft_rev, updatedBy: row.updated_by, updatedAt: row.updated_at }, 409);
          const doc = sanitizeDoc(body.doc || JSON.parse(row.draft_json));
          const problems = validateLocked(kind, doc, locked);
          if (problems.length) return err(req, 422, "LOCKED", problems.join(" "));
          const rev = row.published_rev + 1, at = now();
          await env.DB.batch([
            env.DB.prepare("UPDATE documents SET draft_json=?,published_json=?,draft_rev=draft_rev+1,published_rev=?,updated_at=?,updated_by=? WHERE kind=? AND id=?").bind(JSON.stringify(doc), JSON.stringify(doc), rev, at, actor, kind, id),
            env.DB.prepare("INSERT INTO revisions(id,kind,doc_id,rev,json,actor,action,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(), kind, id, rev, JSON.stringify(doc), actor, "published", at),
            auditStmt(env, actor, "published", `${kind}:${id}`, `Published rev ${rev}`),
          ]);
          return json(req, { ok: true, publishedRev: rev, draftRev: row.draft_rev + 1, updatedAt: at });
        }
        if (action === "rollback" && req.method === "POST") {
          const target = await env.DB.prepare("SELECT json,rev FROM revisions WHERE kind=? AND doc_id=? AND rev=?").bind(kind, id, Number(body.rev)).first();
          if (!target) return err(req, 404, "NOT_FOUND", "Revision not found.");
          const doc = JSON.parse(target.json);
          const problems = validateLocked(kind, doc, locked);
          if (problems.length) return err(req, 422, "LOCKED", problems.join(" "));
          const rev = row.published_rev + 1, at = now();
          // Preserve an unpublished draft that differs from what was public:
          // rollback changes what visitors see, it must not silently erase
          // work in progress. If draft == old published, draft follows the
          // rollback so the undone change does not reappear as a diff.
          const draftJson = rollbackDraftJson(row, target.json);
          await env.DB.batch([
            env.DB.prepare("UPDATE documents SET draft_json=?,published_json=?,draft_rev=draft_rev+1,published_rev=?,updated_at=?,updated_by=? WHERE kind=? AND id=?").bind(draftJson, target.json, rev, at, actor, kind, id),
            env.DB.prepare("INSERT INTO revisions(id,kind,doc_id,rev,json,actor,action,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(), kind, id, rev, target.json, actor, `rollback-to-${target.rev}`, at),
            auditStmt(env, actor, "restored", `${kind}:${id}`, `Rolled back to rev ${target.rev} as rev ${rev}`),
          ]);
          return json(req, { ok: true, publishedRev: rev, draftRev: row.draft_rev + 1, doc: normalizePublicDoc(doc, id), draft: normalizePublicDoc(JSON.parse(draftJson), id) });
        }
        return err(req, 405, "METHOD", "Method not allowed.");
      }

      if (path === "/api/admin/media" && req.method === "POST") {
        const type = req.headers.get("Content-Type") || "";
        if (!/^image\/(png|jpeg|webp|gif|avif|svg\+xml)$/.test(type)) return err(req, 422, "BAD_TYPE", "Images only (png/jpeg/webp/gif/avif/svg).");
        const alt = decodeURIComponent(req.headers.get("X-Alt") || "").trim();
        if (!alt) return err(req, 422, "ALT_REQUIRED", "Alt text is required before upload.");
        const bytes = await req.arrayBuffer();
        if (!bytes.byteLength || bytes.byteLength > MAX_MEDIA) return err(req, 413, "TOO_LARGE", "Image must be 1 byte–5MB; crop/resize first.");
        const id = crypto.randomUUID(), ext = type.split("/")[1].replace("svg+xml", "svg").replace("jpeg", "jpg");
        const key = `media/${id}.${ext}`, name = decodeURIComponent(req.headers.get("X-Filename") || `${id}.${ext}`).slice(0, 200);
        await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: type } });
        await env.DB.batch([
          env.DB.prepare("INSERT INTO media(id,name,r2_key,content_type,alt,focal_x,focal_y,crop,added_at,added_by) VALUES(?,?,?,?,?,50,50,'4:3',?,?)").bind(id, name, key, type, alt, now(), actor),
          auditStmt(env, actor, "media-added", `media:${id}`, name),
        ]);
        return json(req, { ok: true, media: { id, name, src: `${url.origin}/media/${id}`, alt } }, 201);
      }
      m = path.match(/^\/api\/admin\/media\/([\w-]+)$/);
      if (m && (req.method === "PATCH" || req.method === "DELETE")) {
        const meta = await env.DB.prepare("SELECT r2_key FROM media WHERE id=? AND deleted_at IS NULL").bind(m[1]).first();
        if (!meta) return err(req, 404, "NOT_FOUND", "Media not found.");
        if (req.method === "DELETE") {
          await env.MEDIA.delete(meta.r2_key);
          await env.DB.batch([env.DB.prepare("UPDATE media SET deleted_at=? WHERE id=?").bind(now(), m[1]), auditStmt(env, actor, "media-deleted", `media:${m[1]}`, "")]);
          return json(req, { ok: true });
        }
        const body = await req.json().catch(() => ({}));
        await env.DB.batch([
          env.DB.prepare("UPDATE media SET alt=?,focal_x=?,focal_y=?,crop=? WHERE id=?").bind(String(body.alt ?? ""), Number(body.focalX ?? 50), Number(body.focalY ?? 50), String(body.crop ?? "4:3"), m[1]),
          auditStmt(env, actor, "media-edited", `media:${m[1]}`, ""),
        ]);
        return json(req, { ok: true });
      }
      return err(req, 404, "NOT_FOUND", "Unknown route.");
    } catch (e) {
      return err(req, 500, "INTERNAL", String(e?.message || e));
    }
  },
};
