import type { BlockType, ContentBlock, FormConfig, PageContent } from '../content/types';
import { NATIVE_FORM_CHECKING_NOTICE } from './native-forms';

export { NATIVE_FORM_CHECKING_NOTICE };

export const GOOGLE_FORM_CHECKING_NOTICE = NATIVE_FORM_CHECKING_NOTICE;
export const GOOGLE_FORM_ROUTES: Record<string, { label: string; url: string }> = {
  contact: { label: 'Contact form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdod0bwSTUploYdjPoU8lS1EhBAWvLq2g2bnWCBQDVXt7O9yg/viewform' },
  referral: { label: 'Child referral form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSesDkqRwE9VBMF_xAyiQvjA67Oul6XgcUhjYSJ8p57JiIapEw/viewform' },
  feedback: { label: 'Feedback form', url: 'https://docs.google.com/forms/d/e/1FAIpQLScH8hVuu42qz_x9NF01-ByldNnmAaY8ZCmMrkLcm6fNjQV-eg/viewform' },
  training: { label: 'Training enquiry form', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdBJADBSvgtBQJWFuoF_sldTNVswKsIXUW1xd15NqI-Uxd1Jw/viewform' },
};

/**
 * Four forms now render natively in the improved twin. The charity Google
 * Forms remain fallback links only until the native Apps Script endpoint is
 * deployed by Dave/Beans and admin inbox arrival is proved form by form.
 * Canonicalise every stale CMS/local copy: an old simulated config, a Google
 * embed, a wrong fallback URL, or removed checking wording cannot override
 * the native route. Volunteer/membership have no rendered form config and
 * stay simulated if a stale copy invents one.
 */
export function normalizeFormConfig<T extends FormConfig>(form: T): T {
  const route = GOOGLE_FORM_ROUTES[form?.id];
  if (!route) return { ...form, mode: 'simulated', endpoint: null, googleFormUrl: null, proofPending: false };
  const stripStaleDemoNote = (html?: string) => html?.replace(/<p[^>]*class="[^"]*sim-demo-note[^"]*"[^>]*>[\s\S]*?<\/p>/gi, '').trim();
  return {
    ...form,
    introHtml: stripStaleDemoNote(form.introHtml),
    closingHtml: stripStaleDemoNote(form.closingHtml),
    mode: 'native',
    endpoint: null,
    googleFormUrl: route.url,
    googleFormLabel: route.label,
    proofPending: false,
    lockedNotice: NATIVE_FORM_CHECKING_NOTICE,
  };
}


/**
 * The old Christmas card asset is 41% baked-in white on the right. It kept
 * resurfacing on desktop from stale localStorage CMS snapshots / cached
 * bundles even after D1 and the prerender were updated, because hydration
 * swaps the bundled page for the CMS/local copy. Rewrite every legacy
 * Christmas URL to the generated full-frame asset at every entry point so
 * no stale copy can reintroduce the white slab.
 */
export function rewriteChristmasAsset(value: string): string {
  return value
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/(?:img\/)?christmas-robins\.jpg/gi, 'christmas-card-robins.jpg')
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?christmas-robins\.jpg/gi, 'christmas-card-robins.jpg')
    .replace(/https?:\/\/[^"'\s]*live-Christmas-Card-large[^"'\s]*/gi, 'christmas-card-robins.jpg');
}

const DROP_IN_VENUES = [
  'Hartley Hall, Flower Lane, Mill Hill, London NW7 2JA',
  'Holy Trinity Church, Gateway Close, Northwood HA6 2RP',
  'Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon UB10 9LS',
  'St Giles Church Hall, 1 High Road, Ickenham UB10 8LE',
  "St Margaret's Church, Windsor Street, Uxbridge UB8 1AB",
  'Holy Trinity Church, High Street, Wealdstone HA3 5QX',
];
const dropInEmbed = 'https://www.google.com/maps?saddr=' + encodeURIComponent(DROP_IN_VENUES[0]) +
  '&amp;daddr=' + DROP_IN_VENUES.slice(1).map(encodeURIComponent).join('+to:') + '&amp;output=embed';
const dropInRoute = 'https://www.google.com/maps/dir/?api=1&amp;origin=' + encodeURIComponent(DROP_IN_VENUES[0]) +
  '&amp;destination=' + encodeURIComponent(DROP_IN_VENUES[DROP_IN_VENUES.length - 1]) +
  '&amp;waypoints=' + DROP_IN_VENUES.slice(1, -1).map(encodeURIComponent).join('%7C');

/**
 * External-link pass fault: the drop-in map embed pointed at a generic
 * Harrow query (404 to the checker) and the "Open all 6 venues" link was
 * only a two-venue route. Google Maps cannot show six arbitrary pins from
 * one search URL, so both now honestly describe/open a route visiting all
 * six venues. Rewrite stale CMS/local copies at every entry point.
 */
const DROP_IN_DAY_CHIPS = '<button type="button" data-map-day="all" aria-pressed="true">All days</button>' +
  '<button type="button" data-map-day="Mon" aria-pressed="false">Monday</button>' +
  '<button type="button" data-map-day="Tue" aria-pressed="false">Tuesday</button>' +
  '<button type="button" data-map-day="Thu" aria-pressed="false">Thursday</button>' +
  '<button type="button" data-map-day="Fri" aria-pressed="false">Friday</button>';

const CANONICAL_WIZARDS: Record<string, string> = {"get-help": "<div class=\"bcs-wiz\" data-wizard=\"get-help\">\n<p class=\"bcs-wiz-meta\"><span class=\"bcs-wiz-kicker\">Get help in 3 taps</span><span data-wiz-step-label=\"\"><strong>Step 1 of 3</strong></span></p>\n<div class=\"bcs-wiz-track\" data-wiz-track=\"\" role=\"progressbar\" aria-label=\"Your progress\" aria-valuemin=\"1\" aria-valuemax=\"3\" aria-valuenow=\"1\"><div class=\"bcs-wiz-bar\" data-wiz-bar=\"\"></div></div>\n<section data-wiz-step=\"1\">\n<h3 tabindex=\"-1\">Who is this help for?</h3>\n<p>Choose the one that fits you best. You can change your mind at any point.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"grieving\"><strong>I am grieving</strong><span>Someone close to me has died and I would like support for myself.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"supporting\"><strong>I am supporting someone who is grieving</strong><span>A partner, friend, family member or neighbour is bereaved and I want to help them.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"professional\"><strong>I am a professional</strong><span>I work with bereaved people, for example in a school, a GP practice, a hospital or a care setting.</span></button>\n</section>\n<section data-wiz-step=\"2\">\n<h3 tabindex=\"-1\">What do you need now?</h3>\n<p>Choose the one that sounds most helpful today. You can always come back and choose another.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"talk\"><strong>Talk to someone</strong><span>One to one support, in person or by phone, at your own pace.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"group\"><strong>Come to a drop-in group</strong><span>Meet other bereaved people locally, with trained support on hand.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"child\"><strong>Help for a child or young person</strong><span>Support for children and young people who have lost someone close.</span></button>\n</section>\n<section data-wiz-step=\"3\">\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"grieving-talk\">\n<h3 tabindex=\"-1\">Talk to someone, one to one</h3>\n<p>A trained volunteer listener can visit you at home or somewhere you feel comfortable, or talk by phone. It is free, confidential, and there is no waiting-list pressure to be ready before you call.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"bereavement-support-1.html\">About one to one support</a></p>\n<p>Prefer to phone? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm. Outside those hours, leave a message and someone will call you back.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"grieving-group\">\n<h3 tabindex=\"-1\">Come to a drop-in group</h3>\n<p>Our friendly groups meet across Harrow and Hillingdon. Just turn up \u2014 no booking needed \u2014 and a bereavement visitor is there if you would like a private chat.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"drop-in-support-groups.html\">Find a drop-in group</a> <a href=\"contact-us-1.html\">Contact us first</a></p>\n<p>Questions before you travel? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"grieving-child\">\n<h3 tabindex=\"-1\">Help for a child or young person</h3>\n<p>Our specially trained Children\u2019s Visitors support children and young people aged 5\u201318, often at school or at home, with all the right safety checks in place.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"children-and-young-people.html\">Children &amp; Young People</a> <a href=\"childrens-visitors-1.html\">About Children\u2019s Visitors</a></p>\n<p>To talk it through first, call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"supporting-talk\">\n<h3 tabindex=\"-1\">Talk through how to help them</h3>\n<p>You do not have to find the perfect words. Call us and we will talk through what might help, and \u2014 with their permission \u2014 how they can be referred for one to one support.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"visits-and-referrals.html\">Visits and referrals</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"supporting-group\">\n<h3 tabindex=\"-1\">A group they can just turn up to</h3>\n<p>Drop-in groups need no booking and no referral, which can make a first step easier. You can share the day and venue that suits them best.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"drop-in-support-groups.html\">Find a drop-in group</a> <a href=\"contact-us-1.html\">Ask us for advice</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"supporting-child\">\n<h3 tabindex=\"-1\">Help for a bereaved child or young person</h3>\n<p>Our Children\u2019s Visiting Group supports children and young people aged 5\u201318, often at school or at home. A parent or carer\u2019s permission is always needed first.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"children-and-young-people.html\">Children &amp; Young People</a> <a href=\"childrens-visitors-1.html\">About Children\u2019s Visitors</a></p>\n<p>To talk it through, call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"professional-talk\">\n<h3 tabindex=\"-1\">Refer, or talk to us first</h3>\n<p>With the person\u2019s permission, you can refer them for visiting support. If you are not sure whether we are the right service, call us and we will talk it through.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"visits-and-referrals.html\">Visits and referrals</a> <a href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"training.html\">Training for professionals</a></p>\n<p>Office: <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"professional-group\">\n<h3 tabindex=\"-1\">Signpost to a drop-in group</h3>\n<p>Our groups across Harrow and Hillingdon are free, need no booking or referral, and welcome people whenever they feel ready \u2014 recent loss or long ago.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"drop-in-support-groups.html\">Find a drop-in group</a> <a href=\"contact-us-1.html\">Contact us</a></p>\n<p>Office: <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"professional-child\">\n<h3 tabindex=\"-1\">Support for children in your setting</h3>\n<p>Our Children\u2019s Visitors work with bereaved children and young people aged 5\u201318, often in school, always with parent or carer permission and full safety checks.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"children-and-young-people.html\">Children &amp; Young People</a> <a href=\"childrens-visitors-1.html\">About Children\u2019s Visitors</a> <a href=\"https://www.childbereavementuk.org/managing-bereavement-a-guide-for-primary-schools\" target=\"_blank\" rel=\"noopener noreferrer\" data-external=\"true\">Free guide for schools from Child Bereavement UK<span class=\"sr-only\"> (opens in a new tab)</span></a></p>\n<p>Office: <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n</section>\n<div class=\"bcs-wiz-nav\">\n<button type=\"button\" data-wiz-back=\"\" hidden=\"\">\u2190 Back</button>\n<button type=\"button\" data-wiz-again=\"\">Start again</button>\n</div>\n<p class=\"bcs-wiz-note\">Nothing you tap here is sent anywhere. Need someone now? Samaritans <a href=\"tel:116123\">116 123</a> (24 hours).</p>\n</div>", "join": "<div class=\"bcs-wiz\" data-wizard=\"join\">\n<p class=\"bcs-wiz-meta\"><span class=\"bcs-wiz-kicker\">Join us in 3 taps</span><span data-wiz-step-label=\"\"><strong>Step 1 of 3</strong></span></p>\n<div class=\"bcs-wiz-track\" data-wiz-track=\"\" role=\"progressbar\" aria-label=\"Your progress\" aria-valuemin=\"1\" aria-valuemax=\"3\" aria-valuenow=\"1\"><div class=\"bcs-wiz-bar\" data-wiz-bar=\"\"></div></div>\n<section data-wiz-step=\"1\">\n<h2 tabindex=\"-1\">Who are you?</h2>\n<p>Choose the one that fits best. You can always change your mind later.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"volunteer\"><strong>I want to volunteer</strong><span>Give my time or skills to support bereaved people, or help behind the scenes.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"donate\"><strong>I want to donate</strong><span>Make a gift, one off or regular, or in memory of someone.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"fundraise\"><strong>I want to fundraise</strong><span>Raise money with an event, a challenge, or a collection.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"business\"><strong>I am a business</strong><span>Support Bereavement Care as a company, through membership, a gift, or our team\u2019s skills.</span></button>\n</section>\n<section data-wiz-step=\"2\">\n<h3 tabindex=\"-1\">What would you like to give?</h3>\n<div data-wiz-group=\"volunteer\"><p>Volunteering \u2014 which sounds most like you? Full training is given to bereavement visitors.</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"time\"><strong>Time</strong><span>Regular time as a bereavement visitor, at a drop-in group, or helping in the office.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"skills\"><strong>Skills</strong><span>Graphic design, admin, database work, driving, training, or another skill you can share.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"mix\"><strong>A mix</strong><span>Some time and some skills \u2014 whatever is most useful.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like to talk it through first. There is no pressure at all.</span></button>\n</div>\n<div data-wiz-group=\"donate\"><p>Donating \u2014 which kind of gift were you thinking of?</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"one-off\"><strong>A one-off gift</strong><span>A single donation, whenever you are ready.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"regular\"><strong>A regular gift</strong><span>A standing order or membership that helps us plan ahead.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"memory\"><strong>A gift in memory</strong><span>Remembering someone special by supporting others.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like to talk it through first.</span></button>\n</div>\n<div data-wiz-group=\"fundraise\"><p>Fundraising \u2014 what did you have in mind?</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"event\"><strong>An event or challenge</strong><span>A coffee morning, quiz, sponsored challenge, or your own idea.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"collection\"><strong>A collection</strong><span>A collecting tin, supermarket collection, or carol singing.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"committee\"><strong>Join the fundraising committee</strong><span>Help plan the events that keep our service running.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like some ideas first.</span></button>\n</div>\n<div data-wiz-group=\"business\"><p>Business support \u2014 which fits your company best?</p>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"corporate\"><strong>Corporate membership</strong><span>Become a Corporate Member of Bereavement Care.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"gift\"><strong>A gift or sponsorship</strong><span>A company donation or sponsoring an event.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"team-skills\"><strong>Our team\u2019s skills</strong><span>Staff time or professional skills for a small local charity.</span></button>\n<button type=\"button\" class=\"bcs-wiz-choice\" data-wiz-choice=\"unsure\"><strong>Not sure</strong><span>I would like to talk it through first.</span></button>\n</div>\n</section>\n<section data-wiz-step=\"3\">\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"volunteer\">\n<h3 tabindex=\"-1\">Thank you \u2014 let\u2019s talk about volunteering</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">volunteering</strong>. The next step is a friendly conversation with our office \u2014 no commitment, and full training is given to bereavement visitors.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"contact-us-1.html\">Go to Contact Us</a> <a href=\"mailto:admin@bereavementcareandsupport.co.uk?subject=%20Joining%20the%20Bereavement%20Care%20team.\">Email us about joining the team</a> <a href=\"training.html\">About our training</a> </p>\n<p>Prefer to talk first? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm. Outside those hours, leave a message and we will get back to you.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"donate\">\n<h3 tabindex=\"-1\">Thank you for thinking of giving</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">a gift</strong>. Every donation helps keep our support free for bereaved people in Harrow and Hillingdon.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"you-can-donate-here-1.html\">You Can Donate Here</a> <a href=\"membership.html\">Regular giving and membership</a> <a href=\"our-donors.html\">Our donors</a></p>\n<p>Questions about a gift in memory or a standing order? Call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"fundraise\">\n<h3 tabindex=\"-1\">Thank you \u2014 let\u2019s make it happen</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">fundraising</strong>. From fish and chip supper quizzes to carol singing at Harrow on the Hill station, our fundraisers keep this service running.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"#fund-raising\">Fund-Raising at Bereavement Care</a> <a href=\"news.html\">Upcoming events</a> <a href=\"contact-us-1.html\">Tell us your idea</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n<div class=\"bcs-wiz-outcome\" data-wiz-outcome=\"business\">\n<h3 tabindex=\"-1\">Thank you for supporting us as a business</h3>\n<p>You chose: <strong data-wiz-echo=\"2\">business support</strong>. Corporate membership, a company gift, or your team\u2019s skills all make a real difference to a small local charity.</p>\n<p><a class=\"bcs-wiz-cta\" href=\"membership.html\">Corporate membership</a> <a href=\"membership-1.html\">Membership forms</a> <a href=\"contact-us-1.html\">Go to Contact Us</a></p>\n<p>Or call <a href=\"tel:02084275720\">020 8427 5720</a>, Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>\n</section>\n<div class=\"bcs-wiz-nav\">\n<button type=\"button\" data-wiz-back=\"\" hidden=\"\">\u2190 Back</button>\n<button type=\"button\" data-wiz-again=\"\">Start again</button>\n</div>\n<p class=\"bcs-wiz-note\">Nothing you tap here is sent anywhere. Prefer to talk to someone first? That is fine, there is no pressure at all \u2014 call <a href=\"tel:02084275720\">020 8427 5720</a> or email <a href=\"mailto:admin@bereavementcareandsupport.co.uk\">admin@bereavementcareandsupport.co.uk</a>. Office hours: Monday, Wednesday and Thursday, 9am to 3pm.</p>\n</div>"};

/**
 * Get help in 3 taps fault: the CMS sanitiser stripped every stored
 * <button>, so Step 1 choices (and Back/Start again) vanished when the
 * CMS copy replaced the prerender during hydration. The sanitiser now
 * keeps safe buttons, and this guard restores the canonical wizard in
 * any stale CMS/local copy whose choices were already stripped.
 */
export function rewriteWizardButtons(value: string): string {
  let out = value;
  for (const [name, canonical] of Object.entries(CANONICAL_WIZARDS)) {
    const marker = `data-wizard="${name}"`;
    if (!out.includes(marker)) continue;
    const expected = (canonical.match(/data-wiz-choice=/g) || []).length;
    const present = (out.match(/data-wiz-choice=/g) || []).length;
    if (present >= expected && out.includes('data-wiz-back') && out.includes('data-wiz-again')) continue;
    const start = out.indexOf('<div class="bcs-wiz"');
    if (start < 0) continue;
    // Replace the stripped wizard div (balanced) with the canonical one.
    let depth = 0; let end = -1;
    const re = /<div\b[^>]*>|<\/div>/g; re.lastIndex = start;
    let m: RegExpExecArray | null;
    while ((m = re.exec(out))) { depth += m[0].startsWith('<div') ? 1 : -1; if (depth === 0) { end = re.lastIndex; break; } }
    if (end > start) out = out.slice(0, start) + canonical + out.slice(end);
  }
  return out;
}

export function rewriteDropInMap(value: string): string {
  return value
    // CMS sanitiser strips stored <button> elements; restore trusted chips.
    .replace(/(<div class="bc-map-chips"[^>]*>)[\s\S]*?(<\/div>)/gi, `$1${DROP_IN_DAY_CHIPS}$2`)
    .replace(/https:\/\/www\.google\.com\/maps\?q=Harrow%2C\+London(?:&amp;|&)output=embed/gi, dropInEmbed)
    .replace(/https:\/\/www\.google\.com\/maps\/dir\/\?api=1(?:&amp;|&)origin=Hartley%20Hall%2C%20Mill%20Hill%20NW7%202JA(?:&amp;|&)destination=Holy%20Trinity%20Church%2C%20Wealdstone%20HA3%205QX/gi, dropInRoute)
    .replace(/Map: all 6 drop-in venues/g, 'Map: route visiting all 6 drop-in venues')
    .replace(/Open all 6 venues in Google Maps/g, 'Open route visiting all 6 venues in Google Maps');
}


/**
 * Dave confirmed the book price is £25 (IngramSpark), not the £20 on the
 * referring copy. Correct stale £20 book prices and restore the price line
 * if a stale CMS/local copy has no price at all. Targeted at the IngramSpark
 * book card only, so unrelated £20 amounts elsewhere are untouched.
 */
export function rewriteBookPrice(value: string): string {
  if (!/shop\.ingramspark\.com|BEREAVEMENT CARE Story of the Harrow Charity/i.test(value)) return value;
  let out = value
    .replace(/(Available for\s*)(?:£|&pound;|&#0*163;|&#x0*a3;)\s*20(?:\.00)?\b/gi, '$1£25')
    .replace(/(Available for\s*)20\s+pounds\b/gi, '$1£25')
    .replace(/<p([^>]*)>\s*(?:£|&pound;|&#0*163;)\s*20(?:\.00)?\s*<\/p>(?=[\s\S]{0,600}?shop\.ingramspark\.com)/gi,
      '<p$1>Available for £25</p>');
  out = out.replace(/(<p[^>]*>\s*)?(<a\b[^>]*href=(["'])[^"']*shop\.ingramspark\.com[^"']*\3[^>]*>)/gi,
    (match, wrap: string | undefined, anchor: string, _q: string, offset: number, whole: string) =>
      /Available for £25/.test(whole.slice(Math.max(0, offset - 350), offset))
        ? match
        : `<p class="bc-book-price">Available for £25</p>${wrap || ''}${anchor}`);
  return out;
}


/**
 * Checked merger wording: Winston’s Wish is now part of Child Bereavement
 * UK. Rewrite the stale separate-charity Resources link in stale CMS/local
 * copies and point it at the merged charity.
 */
export function rewriteWinstonWording(value: string): string {
  return value
    .replace(/<a([^>]*?)href=(["'])https?:\/\/(?:www\.)?winstonswish\.org\/?\2([^>]*)>Winston[’']s Wish — support for bereaved children and young people<\/a>/gi,
      '<a$1href="https://www.childbereavementuk.org/"$3>Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people</a>')
    .replace(/<a([^>]*?)href=(["'])https?:\/\/(?:www\.)?winstonswish\.org\/?\2([^>]*)><strong>Winston[’']s Wish<\/strong>/gi,
      '<a$1href="https://www.childbereavementuk.org/"$3><strong>Winston’s Wish is now part of Child Bereavement UK</strong>')
    .replace(/<strong>Winston[’']s Wish<\/strong>(<span>support for bereaved children and young people<\/span>)/g,
      '<strong>Winston’s Wish is now part of Child Bereavement UK</strong>$1')
    .replace(/Winston[’']s Wish — support for bereaved children and young people/g,
      'Winston’s Wish is now part of Child Bereavement UK — support for bereaved children and young people');
}


/** Dave asked for the homepage search button below the search picture. */
export function rewriteSearchButtonOrder(value: string): string {
  return value.replace(
    /(<p>\s*<a[^>]*class="[^"]*bc-search-btn[^"]*"[^>]*>[\s\S]*?<\/a>\s*<\/p>)\s*(<img[^>]*class="[^"]*bc-search-img[^"]*"[^>]*>)/gi,
    '$2$1',
  );
}

export function rewriteMistakenHandsAsset(value: string): string {
  // hands-heart-original.jpg only ever named the mistaken homepage copy,
  // so it is safe to purge from a whole stale localStorage snapshot.
  return value.replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?hands-heart-original\.jpg/gi, 'hands-heart-glass.webp');
}
export function rewriteHomepageHands(value: string): string {
  // Accepted non-licensed hero: translucent amber glass heart, whole
  // composition. Homepage-hero scoped: purge the twin stock-style
  // solid-heart URL too (other pages legitimately use that filename).
  return rewriteMistakenHandsAsset(value)
    .replace(/(?:https?:\/\/[^"'\s]+?\/)?(?:\.\/|\/)?assets\/img\/original-hands-heart\.jpg/gi, 'hands-heart-glass.webp')
    .replace(/alt="Hands holding a small heart up to the sunset over the sea"/gi,
      'alt="A hand holding a translucent amber heart up to the sunset over the sea, above an open receiving hand"');
}

export function isExpiredHomepageSeasonalBlock(block: ContentBlock): boolean {
  return /Grief at Christmas|Other support over the Christmas period|return your call the same day/i.test(block.html);
}

export function orderHomepageBlocks(page: PageContent): ContentBlock[] {
  if (page.slug === 'contact-us-1') return page.blocks.filter(b=>!/Download our leaflet PDF/i.test(b.html||''));
  if (page.slug === 'resources' && !page.blocks.some(b=>(b.html||'').includes('Download our leaflet'))) return [...page.blocks,{id:'resources-leaflet',type:'richText' as const,html:'<section class="band"><div class="wrap"><h2>Download our leaflet</h2><p>Share Bereavement Care information with someone who may need support.</p><p><a class="button" href="https://img1.wsimg.com/blobby/go/923b7eaf-a7c5-4a3a-bb40-48a042601ab8/downloads/4ada3657-f5d6-4522-b9eb-450a8be0c615/BC%20leaflet.pdf?ver=1797157333945" target="_blank" rel="noopener noreferrer">Download our leaflet</a></p></div></section>',locked:false,reviewStatus:'approved' as const}];
  if (page.slug === 'faqs') return page.blocks.map(b=>({...b,html:openFaqs(b.html||'',page.slug)}));
  if (page.slug !== 'index') return page.blocks;
  // Dave asked for the improved twin homepage in the live site order:
  // hero, languages, open/closed, search, Listen, stats, routes,
  // Get help/Drop-in/Donate, Christmas/events, Children, bridge, About,
  // bench quote, Remembered, Join, Contact, funder.
  const rank = (block: ContentBlock): number => {
    const html = block.html || '';
    if (block.type === 'hero') return 0;
    if (block.type === 'languageGrid') return 1;
    if (/Get help in 3 taps/i.test(html)) return 1.4;
    if (/bc-status|We are currently closed|We are currently open/i.test(html)) return 3;
    if (/bc-search-panel|bc-search-img/i.test(html)) return 9.5;
    if (/bc-listen/i.test(html)) return 13.5;
    if (/bc-trust-line/i.test(html)) return 0.6;
    if (/bc-stats-banner/i.test(html)) return 0.5;
    if (/stats-row/i.test(html)) return 6;
    if (/Start where you are|Or browse support routes|journey-grid/i.test(html)) return 7;
    
    if (/Grief at Christmas|Other support over/i.test(html)) return 8;
    if (/Future events/i.test(html)) return 9;
    if (/Children and young people/i.test(html)) return 1.3;
    if (/bc-bridge/i.test(html)) return 11;
    if (/About Bereavement Care/i.test(html)) return 12;
    if (/bc-quote|When loss touches your life/i.test(html)) return 13;
    if (/Remembered podcasts/i.test(html)) return 14;
    if (/Join our team/i.test(html)) return 15;
    if (block.type === 'form' || /Contact us/i.test(html)) return 16;
    if (/bc-fund|National Lottery Community Fund/i.test(html)) return 17;
    return 18;
  };
  const withTrust = page.blocks.some(b=>(b.html||'').includes('bc-trust-line')) ? page.blocks : [{id:'index-trust-line',type:'richText' as const,html:'<p class="bc-trust-line">Free · Confidential · Harrow and Hillingdon · Since 1981</p>',locked:false,reviewStatus:'approved' as const},...page.blocks];
  const withStats = withTrust.some(b=>(b.html||'').includes('bc-stats-banner')) ? withTrust : [{id:'index-stats-banner',type:'richText' as const,html:'<div class="bc-stats-banner" role="region" aria-label="Bereavement Care facts"><div class="bc-stats-track"><span>Founded 1981 · Over 45 years of caring and support</span><span>About 150 volunteers · A dedicated team who care</span><span>Free support · No fees or charges</span><span aria-hidden="true">Founded 1981 · Over 45 years of caring and support</span><span aria-hidden="true">About 150 volunteers · A dedicated team who care</span><span aria-hidden="true">Free support · No fees or charges</span></div></div>',locked:false,reviewStatus:'approved' as const},...withTrust];
  return withStats
    .filter((block,idx,arr) => !/Or browse support routes|Start where you are|journey-grid|stats-row/i.test(block.html || '') && arr.findIndex(b=>(b.html||'').replace(/\s+/g,' ').trim()===(block.html||'').replace(/\s+/g,' ').trim())===idx)
    .map((block, index) => ({ block, index, rank: rank(block) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ block }) => ({ ...block, html: enhanceStatsBanner(block.html || '') }));
}

const BLOCK_TYPES = new Set<BlockType>([
  'hero', 'richText', 'journeyCards', 'crisis', 'form', 'media', 'mediaGrid', 'resourceGrid', 'languageGrid',
]);

/**
 * Normalise a published page coming from the CMS server before it replaces
 * the prerendered bundled page during hydration.
 *
 * A section added in the CMS has an id/type that the bundled page has never
 * seen (for example `faqs-block-1735…` / `richText`). It must render exactly
 * like a bundled section: unknown or missing types fall back to a text
 * section instead of being dropped, and missing/duplicate ids are made
 * unique so React keys cannot collide with an existing section and swallow
 * the new one. Drafts are untouched — this only shapes the public copy.
 */
export function openFaqs(html:string,slug:string){if(slug!=='faqs')return html;return html.replace(/<details(?![^>]*\bopen\b)/g,'<details open')}
export function removeDuplicateCrisis(html:string,slug:string){if(slug!=='what-to-expect-1')return html;return html.replace(/<div class="crisis crisis-compact" role="region" aria-labelledby="crisis-h">[\s\S]*?<\/div>/,'')}
export function rewriteOfficeStatus(html:string,slug:string){if(slug!=='index')return html;return html.replace(/<p class="hero-meta">Office open Monday, Wednesday and Thursday, 9am[^<]*<\/p>/,'<p class="hero-meta" data-office-status>We are currently closed. The office is open Monday, Wednesday and Thursday, 9am to 3pm. Call 020 8427 5720. Leave a message and someone will call you back. Email admin@bereavementcareandsupport.co.uk</p>')}
export function rewriteChildrenPicture(html:string,slug:string){if(slug!=='index')return html;return html.split('https://new.bereavementcareandsupport.co.uk/assets/img/prod-childrenservice1.jpg').join('https://img1.wsimg.com/isteam/ip/923b7eaf-a7c5-4a3a-bb40-48a042601ab8/children-service-indian-boy.jpg')} 
export function rewriteBookPicture(html:string,slug:string){if(slug!=='bereavement-care-book-1')return html;return html.replace(/<img([^>]*class="[^"]*bc-book[^"]*"[^>]*?)src="[^"]*"/,'<img$1src="https://new.bereavementcareandsupport.co.uk/assets/img/original-hands-heart.jpg"')} 
/**
 * Dave's decision: Richard Conradi insists the Advance Personal Information
 * form stays on his external site, where he measures how many people use
 * it; other charities use it too. Never link straight to the underlying
 * Drive file or host a BCS copy/form/signpost replacement. Stale CMS or
 * local copies carrying the direct Drive link and Drive wording are
 * rewritten to Richard's measured link with the live advert warning.
 */
export function rewriteApiLink(html:string){
  return html
    .split('https://drive.google.com/file/d/10ZfTyV1RirKJlCOR_U409MAgE2sFSF3h/view?usp=share_link').join('https://bit.ly/bereavement-care')
    .replace(/Our 'My Last Wishes' document allows/g, "Richard Conradi's external Advance Personal Information form allows")
    .replace(/>Get the form(<span class="sr-only">)/g, ">Get the form from Richard Conradi's external website$1")
    .replace(/<p class="small-text">This opens a document in Google Drive[^<]*<\/p>/g, '<p><strong>An advert may show first. Please ignore it. Press continue to destination, or just wait 8 seconds and the form will open.</strong></p>')
    .replace(/our own end of life planning guide, with a death admin checklist/g, "Richard Conradi's external form — an advert may show first");
}
export function rewriteTrainingPicture(html:string,slug:string){if(slug!=='training')return html;return html.split('https://new.bereavementcareandsupport.co.uk/assets/img/live-childrenservice1.jpg').join('https://img1.wsimg.com/isteam/ip/923b7eaf-a7c5-4a3a-bb40-48a042601ab8/children-service-indian-boy.jpg')} 
export function rewriteFormLogo(html:string){return html.replace(/(<iframe[^>]*docs\.google\.com\/forms[^>]*>)/g,'<div class="bc-form-logo"><img src="https://new.bereavementcareandsupport.co.uk/assets/img/bcs-logo.png" alt="Bereavement Care and Support" onerror="this.style.display=\'none\'"></div>$1')} 

export function enhanceStatsBanner(html:string):string{
  if(!html.includes('bc-stats-banner')) return html;
  let out=html.replace('<div class="bc-stats-banner" aria-label="Bereavement Care facts">','<div class="bc-stats-banner" role="region" aria-label="Bereavement Care facts">');
  for(const label of ['Founded 1981 · Over 45 years of caring and support','About 150 volunteers · A dedicated team who care','Free support · No fees or charges']){
    const plain=`<span>${label}</span>`; const first=out.indexOf(plain); const second=out.indexOf(plain,first+plain.length);
    if(second!==-1) out=out.slice(0,second)+`<span aria-hidden="true">${label}</span>`+out.slice(second+plain.length);
  }
  return out;
}
export function rewriteStatsBanner(html:string,slug:string){if(slug!=='index')return html;return enhanceStatsBanner(html).replace(/<p class="eyebrow">Free[^<]*Confidential[^<]*No time limit<\/p>/,'')}
export function normalizePublishedPage(doc: PageContent, slug: string): PageContent | null {
  if (!doc || doc.slug !== slug || !Array.isArray(doc.blocks)) return null;
  const seen = new Set<string>();
  const blocks: ContentBlock[] = doc.blocks.filter((block) => !(slug==='contact-us-1' && /Download our leaflet PDF/i.test(block.html||'')) && (slug !== 'index' || (!isExpiredHomepageSeasonalBlock(block as ContentBlock) && !(block.html||'').includes('bc-status')))).map((block, index) => {
    let id = typeof block?.id === 'string' && block.id.trim() ? block.id : `${slug}-block-${index + 1}`;
    if (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    return {
      ...block,
      id,
      type: BLOCK_TYPES.has(block?.type) ? block.type : 'richText',
      html: typeof block?.html === 'string' ? openFaqs(rewriteFormLogo(rewriteTrainingPicture(rewriteApiLink(rewriteBookPicture(rewriteChildrenPicture(rewriteStatsBanner(rewriteOfficeStatus(removeDuplicateCrisis(rewriteSearchButtonOrder(rewriteWizardButtons(rewriteWinstonWording(rewriteBookPrice(rewriteDropInMap(slug === 'index' && block?.type === 'hero' ? rewriteHomepageHands(rewriteChristmasAsset(block.html)) : rewriteChristmasAsset(block.html)))))),slug),slug),slug),slug),slug)),slug)),slug) : '',
      locked: Boolean(block?.locked),
      reviewStatus: block?.reviewStatus || 'approved',
    };
  });
  const insertTrustLine = slug==='index' && !blocks.some(b=>(b.html||'').includes('bc-trust-line')) ? [{id:'index-trust-line',type:'richText' as const,html:'<p class="bc-trust-line">Free · Confidential · Harrow and Hillingdon · Since 1981</p>',locked:false,reviewStatus:'approved' as const},...blocks] : blocks;
  const insertStatsBanner = slug==='index' && !insertTrustLine.some(b=>(b.html||'').includes('bc-stats-banner')) ? [{id:'index-stats-banner',type:'richText' as const,html:'<div class="bc-stats-banner" role="region" aria-label="Bereavement Care facts"><div class="bc-stats-track"><span>Founded 1981 · Over 45 years of caring and support</span><span>About 150 volunteers · A dedicated team who care</span><span>Free support · No fees or charges</span><span aria-hidden="true">Founded 1981 · Over 45 years of caring and support</span><span aria-hidden="true">About 150 volunteers · A dedicated team who care</span><span aria-hidden="true">Free support · No fees or charges</span></div></div>',locked:false,reviewStatus:'approved' as const},...insertTrustLine] : insertTrustLine;
  return {
    ...doc,
    blocks: slug==='resources' && !insertStatsBanner.some(b=>(b.html||'').includes('Download our leaflet')) ? [...orderHomepageBlocks({ ...doc, blocks: insertStatsBanner }), {id:'resources-leaflet',type:'richText' as const,html:'<section class="band"><div class="wrap"><h2>Download our leaflet</h2><p>Share Bereavement Care information with someone who may need support.</p><p><a class="button" href="https://img1.wsimg.com/blobby/go/923b7eaf-a7c5-4a3a-bb40-48a042601ab8/downloads/4ada3657-f5d6-4522-b9eb-450a8be0c615/BC%20leaflet.pdf?ver=1797157333945" target="_blank" rel="noopener noreferrer">Download our leaflet</a></p></div></section>',locked:false,reviewStatus:'approved' as const}] : orderHomepageBlocks({ ...doc, blocks: insertStatsBanner }),
    forms: Array.isArray(doc.forms) ? doc.forms.map((form) => normalizeFormConfig(form)) : [],
    media: Array.isArray(doc.media) ? doc.media.map((m, index) => ({ ...m, src: typeof m?.src === 'string' ? (slug === 'index' && index === 0 ? rewriteHomepageHands(rewriteChristmasAsset(m.src)) : rewriteChristmasAsset(m.src)) : m?.src })) : [],
  };
}
