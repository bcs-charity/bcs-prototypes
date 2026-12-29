-- BCS volunteer/training portal (Jon-side proof). Dummy data only.
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL,
  starts_at TEXT NOT NULL, venue TEXT NOT NULL, lead TEXT NOT NULL,
  detail TEXT NOT NULL, roles TEXT NOT NULL, places TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  meta TEXT NOT NULL, roles TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS resources (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  tags TEXT NOT NULL, roles TEXT NOT NULL, href TEXT, file_key TEXT,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  version TEXT NOT NULL, href TEXT, file_key TEXT,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS updates (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  posted_at TEXT NOT NULL, roles TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  route TEXT NOT NULL, roles TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS availability (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL,
  role_preview TEXT NOT NULL, days TEXT NOT NULL, interest TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL,
  action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);

INSERT OR REPLACE INTO sessions VALUES
('s1','Listener supervision — January','Supervision','2027-01-13T10:00:00Z','The Lodge, 64 Pinner Road, Harrow','Supervision lead (dummy)','Monthly reflective supervision for active listeners. Bring themes and learning, never identifiable client details.','listener,admin','8 places · 5 booked (dummy)',1),
('s2','Initial Bereavement Training — spring cohort, session 1','Training','2027-02-03T09:30:00Z','The Lodge, 64 Pinner Road, Harrow','Training team (dummy)','First session of the spring cohort: welcome, listening foundations and boundaries. Sponsorship and recent-bereavement rules apply.','trainer,office,admin','14 places · 9 booked (dummy)',1),
('s3','Children & Grief course — session 1','Training','2027-02-24T09:30:00Z','The Lodge, 64 Pinner Road, Harrow','Children''s visiting lead (dummy)','Working with bereaved children aged 5–17 and young people 18–25, school/home visiting and child safeguarding.','children,trainer,admin','12 places · 7 booked (dummy)',1),
('s4','Drop-in group leaders briefing','Groups','2027-01-20T11:00:00Z','The Lodge, 64 Pinner Road, Harrow','Groups coordinator (dummy)','Welcome role, private-chat boundaries, venue setup and what to do if someone needs urgent signposting.','groups,admin','6 venues · all leaders (dummy)',1),
('s5','Safeguarding refresher — adults and children','Training','2027-03-10T10:00:00Z','The Lodge, 64 Pinner Road, Harrow','Designated lead (dummy)','Annual refresher: recognising concern, recording factually, escalation route and confidentiality limits.','listener,children,groups,office,trainer,admin','20 places · 11 booked (dummy)',1),
('s6','Office volunteers briefing','Office','2027-01-18T09:30:00Z','Office, The Lodge','Office coordinator (dummy)','Enquiry handling, callback list, form routing and confidentiality. Real responses stay restricted to office/safeguarding.','office,admin','6 places · 4 booked (dummy)',1),
('s7','Reflective practice — anniversaries and Christmas','Supervision','2027-03-24T10:00:00Z','The Lodge, 64 Pinner Road, Harrow','Supervision lead (dummy)','Seasonal themes, anniversaries and supporting people through firsts. Learning only, no case material.','listener,children,groups,admin','10 places · 6 booked (dummy)',1),
('s8','Annual conference planning group','Planning','2027-04-14T11:00:00Z','The Lodge, 64 Pinner Road, Harrow','Conference team (dummy)','Speakers, venue, programme and volunteer roles for the annual conference.','office,trainer,admin','8 places · 3 booked (dummy)',1);

INSERT OR REPLACE INTO courses VALUES
('c1','Initial Bereavement Training','For anyone interested in offering support to bereaved adults and children in their community or workplace. Sponsored by a professional group or individual; not accepted within two years of a close bereavement.','Spring cohort · 6 sessions (dummy dates)','listener,trainer,office,admin',1),
('c2','Children & Grief','For anyone who would like to work with bereaved children, with sponsorship and the same recent-bereavement safeguard.','Spring cohort · 4 sessions (dummy dates)','children,trainer,admin',1),
('c3','Listener pathway','Induction, shadowing an experienced visitor, first visits with supervision, then monthly supervision and annual refresher.','Pathway · Dave to shape','listener,admin',1),
('c4','Group volunteer pathway','Welcome role, private-chat boundaries, venue setup, escalation and group-leader development.','Pathway · Dave to shape','groups,admin',1),
('c5','Office/admin pathway','Enquiry handling, confidentiality, callback practice, form routing and office systems. Real responses stay restricted.','Pathway · Dave to shape','office,admin',1),
('c6','Trainer pathway','Session plans, materials, attendance and feedback. No invented accreditation claims.','Pathway · Dave to shape','trainer,admin',1);

INSERT OR REPLACE INTO resources VALUES
('r1','Safeguarding children — quick route card','One-page dummy route card: immediate danger 999, then designated lead via office. No case details in portal forms.','safeguarding,children,policy','children,listener,groups,office,trainer,admin',NULL,'safeguarding-children-route-card.txt',1),
('r2','Safeguarding adults — quick route card','One-page dummy route card for adult safeguarding concerns and confidentiality limits.','safeguarding,adults,policy','listener,groups,office,trainer,admin',NULL,'safeguarding-adults-route-card.txt',1),
('r3','Visit preparation checklist','Dummy checklist: confirm visit, boundaries, lone-working, what to take, what never to promise.','listener,visits,checklist','listener,admin',NULL,'visit-preparation-checklist.txt',1),
('r4','Group welcome guide','Dummy guide: room setup, welcoming newcomers, private-chat offer, closing the session kindly.','groups,welcome,guide','groups,admin',NULL,'group-welcome-guide.txt',1),
('r5','Supporting children — Listen transcript','Read the cleaned transcript beside the audio on the public prototype.','children,listen,transcript','children,listener,trainer,admin','https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/transcripts/supporting-children.html',NULL,1),
('r6','What to expect — Listen transcript','What support feels like and how first contact works.','listening,listen,transcript','listener,office,trainer,admin','https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/transcripts/what-to-expect.html',NULL,1),
('r7','Bereavement leaflet (public PDF)','Public leaflet for visitors and signposting.','leaflet,signposting,public','listener,children,groups,office,trainer,admin','https://bcs-charity.github.io/bcs-prototypes/improved-react/bereavement-care-leaflet.pdf',NULL,1),
('r8','School liaison — dummy template','Dummy template for agreeing school visits with parent/carer permission. Dave to replace with real wording.','children,school,template','children,office,admin',NULL,'school-liaison-template.txt',1),
('r9','Expenses — dummy claim guide','Dummy guide to mileage, parking and receipts. Real claims need Dave-confirmed finance route.','expenses,forms,office','listener,children,groups,office,trainer,admin',NULL,'expenses-guide.txt',1),
('r10','Supervision preparation prompts','Dummy prompts: what stayed with you, what you learned, what support you need. Themes only.','supervision,reflective','listener,children,groups,admin',NULL,'supervision-prompts.txt',1);

INSERT OR REPLACE INTO policies VALUES
('p1','Safeguarding children policy','Public policy preview and PDF download on the prototype. Dummy portal copy points to the public version.','Public version','https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/safeguarding-policies.html',NULL,1),
('p2','Safeguarding adults policy','Public policy preview and PDF download on the prototype.','Public version','https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/safeguarding-policies.html',NULL,1),
('p3','Privacy policy','Public privacy information. Native-form/CMS wording documented for Dave checking.','Public version','https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/privacy-policy.html',NULL,1),
('p4','Lone working — dummy draft','Dummy draft for Dave to shape: visit confirmation, check-in/out, what to do if a visit feels unsafe.','Draft v0.1 dummy',NULL,'lone-working-draft.txt',1),
('p5','Confidentiality — dummy draft','Dummy draft: what stays confidential, safeguarding limits, supervision themes without identifiers.','Draft v0.1 dummy',NULL,'confidentiality-draft.txt',1);

INSERT OR REPLACE INTO updates VALUES
('u1','Portal proof ready for Dave to reshape','Real authenticated portal on Jon-side Cloudflare with dummy sessions, resources, policies and availability. No real personal or client data.','2026-12-29','listener,children,groups,office,trainer,admin',1),
('u2','Spring training cohorts — dummy dates','Initial Bereavement Training and Children & Grief dummy cohorts are in Sessions so Dave can see the shape. Real dates to confirm.','2026-12-29','trainer,office,admin',1),
('u3','Office hours reminder','Office open Monday, Wednesday and Thursday, 9am–3pm. Leave a message outside those hours and someone will call back.','2026-12-29','listener,children,groups,office,trainer,admin',1),
('u4','Safeguarding route cards added','Dummy one-page route cards for children and adults are in Resources. Dave to confirm designated lead route before real use.','2026-12-29','listener,children,groups,office,trainer,admin',1);

INSERT OR REPLACE INTO contacts VALUES
('k1','Office','The Lodge, 64 Pinner Road, Harrow HA1 4HZ. Monday, Wednesday and Thursday, 9am–3pm.','020 8427 5720 · admin@bereavementcareandsupport.co.uk','listener,children,groups,office,trainer,admin',1),
('k2','Safeguarding escalation (dummy)','Designated lead route to be confirmed by Dave. Immediate danger: call 999 first. No case details in portal forms.','Via office 020 8427 5720 (dummy route)','listener,children,groups,office,trainer,admin',1),
('k3','Supervision contact (dummy)','Named supervisor and preferred contact route to be confirmed by Dave.','Via office (dummy)','listener,children,groups,admin',1),
('k4','Training coordinator (dummy)','Course bookings, sponsorship queries and cohort waiting list.','Via office (dummy)','trainer,office,admin',1),
('k5','Urgent signposting','Samaritans 116 123 free 24 hours. Childline 0800 1111. Shout text 85258. We are not a crisis service.','116 123 · 0800 1111 · 999 danger','listener,children,groups,office,trainer,admin',1);
-- Community/collaboration layer (29 Dec 2026). Dummy data only.
-- Safeguarding boundary: team connection, learning and logistics only.
-- No client discussion, names, case details or personal records.
CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, role_label TEXT NOT NULL,
  roles TEXT NOT NULL, area TEXT NOT NULL, interests TEXT NOT NULL,
  buddy TEXT NOT NULL, availability TEXT NOT NULL, bio TEXT NOT NULL,
  colour TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL,
  title TEXT NOT NULL, body TEXT NOT NULL, kind TEXT NOT NULL,
  roles TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS threads (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, topic TEXT NOT NULL,
  author TEXT NOT NULL, body TEXT NOT NULL, roles TEXT NOT NULL,
  created_at TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS thread_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT NOT NULL,
  author TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS circles (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL,
  detail TEXT NOT NULL, members TEXT NOT NULL, next_meet TEXT NOT NULL,
  roles TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS shoutouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL,
  recipient TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL,
  hearts INTEGER NOT NULL DEFAULT 0, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS polls (
  id TEXT PRIMARY KEY, question TEXT NOT NULL, detail TEXT NOT NULL,
  roles TEXT NOT NULL, closes_at TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS poll_options (
  id TEXT PRIMARY KEY, poll_id TEXT NOT NULL, label TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS poll_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, poll_id TEXT NOT NULL,
  option_id TEXT NOT NULL, email TEXT NOT NULL, created_at TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1, UNIQUE(poll_id, email)
);
CREATE TABLE IF NOT EXISTS swaps (
  id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL,
  kind TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL,
  when_label TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL, is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS resource_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, resource_id TEXT NOT NULL,
  author TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS collab_docs (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  status TEXT NOT NULL, owner TEXT NOT NULL, roles TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, detail TEXT NOT NULL,
  kind TEXT NOT NULL, roles TEXT NOT NULL, created_at TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);

INSERT OR REPLACE INTO team_members VALUES
('m1','Maya Patel (dummy)','Bereavement listener','listener,admin','Harrow','Anniversaries, first visits, tea','Buddy: Ruth (dummy)','Mon & Wed','Listener for three years in this dummy directory. Happy to buddy new listeners and share what helped in supervision.','#0b6b4f',1),
('m2','Ruth Okafor (dummy)','Listener + buddy','listener,admin','Wealdstone','New starters, reflective practice','Buddy: Maya (dummy)','Wed & Thu','Buddy/mentor in the dummy data. Ask me about first-visit nerves and supervision themes.','#7c4dff',1),
('m3','Tom Ellery (dummy)','Children''s visitor','children,admin','Pinner','Schools, memory boxes, siblings','Buddy: Priya (dummy)','Thu','Children''s visiting dummy profile. Keen on school liaison and age-appropriate resources.','#1565c0',1),
('m4','Priya Shah (dummy)','Children''s visitor + mentor','children,trainer,admin','Harrow','Children & Grief course, schools','Mentor for Tom (dummy)','Mon & Thu','Mentor dummy profile for children''s visitors.','#ad1457',1),
('m5','George Mensah (dummy)','Drop-in group host','groups,admin','Uxbridge','Welcome, room setup, new faces','Buddy: Elaine (dummy)','Group days','Group host dummy profile. I look after the welcome table and name badges.','#ef6c00',1),
('m6','Elaine Brooks (dummy)','Group volunteer','groups,admin','Ickenham','Newcomers, signposting, cakes','Buddy: George (dummy)','Group days','Dummy group volunteer who loves helping first-timers feel at ease.','#00838f',1),
('m7','Samira Khan (dummy)','Office volunteer','office,admin','The Lodge','Callbacks, forms, rotas','Buddy: Jo (dummy)','Mon & Wed','Office dummy profile. I keep the callback list tidy and the kettle on.','#5e35b1',1),
('m8','Jo Whitaker (dummy)','Trainer','trainer,admin','The Lodge','Initial training, boundaries','Buddy: Samira (dummy)','Wed','Trainer dummy profile for cohort sessions and materials.','#2e7d32',1);

INSERT OR REPLACE INTO announcements (id,author,title,body,kind,roles,pinned,created_at,is_dummy) VALUES
(1,'Office team (dummy)','Welcome to the team space','This board is for connection, learning and logistics. Please never discuss identifiable clients or case details here — supervision and the safeguarding route are for that.','Notice','listener,children,groups,office,trainer,admin',1,'2026-12-29T09:00:00Z',1),
(2,'Jo Whitaker (dummy)','Spring cohort buddies needed','We are pairing each new listener with a buddy for their first month. Shout if you can help in February (dummy).','Ask','listener,trainer,admin',0,'2026-12-29T10:30:00Z',1),
(3,'George Mensah (dummy)','Uxbridge group room change','Dummy notice: the Uxbridge drop-in uses the side room in January while the hall is repainted.','Groups','groups,office,admin',0,'2026-12-28T15:00:00Z',1);

INSERT OR REPLACE INTO threads VALUES
('t1','What helped on your first visit?','Listening practice','Ruth Okafor (dummy)','Themes only, no client details. For me: arriving early, breathing, and remembering silence is allowed. What helped you?','listener,admin','2026-12-27T11:00:00Z',1),
('t2','Memory box ideas for different ages','Children & young people','Priya Shah (dummy)','Sharing resource ideas only. What has worked well for 5–7s versus teenagers?','children,trainer,admin','2026-12-26T14:00:00Z',1),
('t3','Welcoming someone who arrives in tears','Drop-in groups','Elaine Brooks (dummy)','Practical welcome ideas: quiet corner, tissues, a named host, no rush to talk. What does your group do?','groups,admin','2026-12-25T10:00:00Z',1),
('t4','Supervision themes this month','Reflective practice','Maya Patel (dummy)','Anniversaries and firsts came up a lot. Learning only — what themes are you taking to supervision?','listener,children,groups,admin','2026-12-24T16:00:00Z',1);
INSERT OR REPLACE INTO thread_posts (id,thread_id,author,body,created_at,is_dummy) VALUES
(1,'t1','Maya Patel (dummy)','Knowing I could say “I don''t know, but I can find out” took the pressure off.','2026-12-27T12:00:00Z',1),
(2,'t1','Jo Whitaker (dummy)','And debriefing with your buddy afterwards. That is what buddies are for.','2026-12-27T13:30:00Z',1),
(3,'t2','Tom Ellery (dummy)','For teenagers, a playlist or photo prompts often beat craft. For little ones, decorating the box is half the point.','2026-12-26T15:00:00Z',1),
(4,'t3','George Mensah (dummy)','We keep two chairs slightly apart from the circle so nobody feels on show.','2026-12-25T11:00:00Z',1);

INSERT OR REPLACE INTO circles VALUES
('cir1','Listener supervision circle A','Supervision circle','Monthly reflective supervision. Themes and learning only, never identifiable client material.','Maya, Ruth, +4 (dummy)','Wed 13 Jan 2027, 10am','listener,admin',1),
('cir2','New listener buddies','Buddy / mentor','Each new listener paired with an experienced buddy for the first month: check-ins before/after first visits.','Ruth ↔ Maya, +3 pairs (dummy)','Pairs confirmed February (dummy)','listener,trainer,admin',1),
('cir3','Children''s visitors circle','Supervision circle','School/home visiting themes, safeguarding refreshers and resource sharing.','Priya, Tom, +3 (dummy)','Thu 21 Jan 2027, 11am','children,admin',1),
('cir4','Group hosts circle','Peer circle','Welcome role, tricky moments, venue logistics and celebrating what works.','George, Elaine, +5 (dummy)','Group leaders briefing, 20 Jan','groups,admin',1),
('cir5','Office team huddle','Team huddle','Callback list, forms routing and rota gaps. Real responses stay restricted to office/safeguarding.','Samira, Jo, +2 (dummy)','Mon 18 Jan 2027, 9:30am','office,admin',1);

INSERT OR REPLACE INTO shoutouts (id,author,recipient,body,created_at,hearts,is_dummy) VALUES
(1,'Elaine Brooks (dummy)','George Mensah (dummy)','Thank you for staying late to help a newcomer find the bus stop.','2026-12-28T17:00:00Z',6,1),
(2,'Tom Ellery (dummy)','Priya Shah (dummy)','Your school liaison checklist made my first school visit calm and clear.','2026-12-27T18:00:00Z',4,1),
(3,'Samira Khan (dummy)','Office team (dummy)','Callback list cleared before Christmas — team effort.','2026-12-24T15:00:00Z',9,1);

INSERT OR REPLACE INTO polls VALUES
('poll1','Best time for the next team social?','Dummy poll to shape a get-together. No client matters, just cake logistics.','listener,children,groups,office,trainer,admin','2027-01-15',1),
('poll2','Which refresher topic next?','Dummy poll for training planning.','listener,children,groups,trainer,admin','2027-01-20',1);
INSERT OR REPLACE INTO poll_options VALUES
('po1','poll1','Weekday lunch at The Lodge',7,1),
('po2','poll1','Saturday morning walk + coffee',11,1),
('po3','poll1','Early evening, after groups',4,1),
('po4','poll2','Anniversaries and firsts',9,1),
('po5','poll2','Sudden/traumatic bereavement awareness',6,1),
('po6','poll2','Supporting bereaved teenagers',8,1);

INSERT OR REPLACE INTO swaps (id,author,kind,title,detail,when_label,status,created_at,is_dummy) VALUES
(1,'Maya Patel (dummy)','Cover request','Listener supervision cover','Dummy: could someone take my supervision notes slot? I will return the favour in February.','Wed 13 Jan 2027','open','2026-12-29T08:00:00Z',1),
(2,'George Mensah (dummy)','Offer','Extra host for Uxbridge group','Dummy offer: I can host an extra session in January if another group is short.','January group days','open','2026-12-28T12:00:00Z',1),
(3,'Samira Khan (dummy)','Swap','Office Monday ↔ Wednesday','Dummy swap request for office cover, either week.','January office days','open','2026-12-27T09:00:00Z',1);

INSERT OR REPLACE INTO resource_comments (id,resource_id,author,body,created_at,is_dummy) VALUES
(1,'r3','Ruth Okafor (dummy)','The “what never to promise” section is gold for new listeners.','2026-12-26T10:00:00Z',1),
(2,'r4','Elaine Brooks (dummy)','We added name badges to our room setup after reading this.','2026-12-25T10:00:00Z',1),
(3,'r10','Maya Patel (dummy)','Prompt 2 helped me prepare for supervision this month.','2026-12-24T10:00:00Z',1);

INSERT OR REPLACE INTO collab_docs VALUES
('d1','Welcome pack for new volunteers','Shared draft placeholder: buddy intro, supervision rhythm, safeguarding route, who to ask. Link to charity Workspace doc later — no personal data.','Draft placeholder','Jo Whitaker (dummy)','listener,children,groups,office,trainer,admin',1),
('d2','Group host handbook','Collaborative handbook placeholder: room setup, welcome script, private-chat boundaries, escalation.','In review (dummy)','George Mensah (dummy)','groups,admin',1),
('d3','Training session plans — spring','Trainer collaboration placeholder: session outlines and materials checklist.','Draft placeholder','Trainer team (dummy)','trainer,office,admin',1),
('d4','Resource wish list','Team wish list placeholder: books, memory-box materials, leaflet stock.','Open for ideas (dummy)','Office team (dummy)','listener,children,groups,office,trainer,admin',1);

INSERT OR REPLACE INTO notifications VALUES
('n1','3 new board posts','Welcome notice, buddy ask and Uxbridge room change (dummy digest).','Board','listener,children,groups,office,trainer,admin','2026-12-29T09:00:00Z',1),
('n2','Supervision circle next meets 13 Jan','Listener supervision circle A, 10am at The Lodge (dummy).','Calendar','listener,admin','2026-12-29T09:00:00Z',1),
('n3','Poll closes 15 Jan','Team social timing poll is open (dummy).','Poll','listener,children,groups,office,trainer,admin','2026-12-29T09:00:00Z',1),
('n4','1 open cover request','Supervision cover request for 13 Jan (dummy).','Swaps','listener,admin','2026-12-29T09:00:00Z',1);
-- Google Workspace integration placeholders (29 Dec 2026). Dummy only.
-- Dave administers charity Google Workspace; Jon has full access for
-- experiment/development. No sensitive data, no live charity links yet:
-- hrefs point at public Google Workspace product pages as placeholders
-- until Dave confirms shared drive/calendar/group destinations.
CREATE TABLE IF NOT EXISTS workspace_links (
  id TEXT PRIMARY KEY, product TEXT NOT NULL, title TEXT NOT NULL,
  detail TEXT NOT NULL, href TEXT NOT NULL, status TEXT NOT NULL,
  icon TEXT NOT NULL, roles TEXT NOT NULL,
  is_dummy INTEGER NOT NULL DEFAULT 1
);
INSERT OR REPLACE INTO workspace_links VALUES
('w1','Drive','Team shared drive','Placeholder for a charity Workspace shared drive: welcome pack, handbooks, templates. Dave to confirm folder structure and sharing; no client material.','https://workspace.google.com/products/drive/','Placeholder — Dave to connect','hard-drive','listener,children,groups,office,trainer,admin',1),
('w2','Docs','Collaborative documents','Placeholder for Docs co-editing: welcome pack, group handbook, training plans. Comments/suggestions instead of emailing versions.','https://workspace.google.com/products/docs/','Placeholder — Dave to connect','file-text','listener,children,groups,office,trainer,admin',1),
('w3','Sheets','Rota & resource sheets','Placeholder for Sheets: dummy rota, resource wish list, training attendance shape. Real sheets stay restricted; no client rows.','https://workspace.google.com/products/sheets/','Placeholder — Dave to connect','table','office,trainer,groups,admin',1),
('w4','Calendar','Team calendar','Placeholder for a shared team calendar: supervision, cohorts, group sessions. Portal calendar can mirror it later via least-privilege API access.','https://workspace.google.com/products/calendar/','Placeholder — Dave to connect','calendar-days','listener,children,groups,office,trainer,admin',1),
('w5','Meet','Supervision & training Meet links','Placeholder for Meet links attached to circle/session invites. Recording/transcription off unless Dave confirms policy.','https://workspace.google.com/products/meet/','Placeholder — Dave to connect','video','listener,children,groups,trainer,admin',1),
('w6','Groups','Team mailing groups','Placeholder for Google Groups: listeners, children''s visitors, group hosts, office. Announcements without exposing personal addresses.','https://workspace.google.com/products/groups/','Placeholder — Dave to connect','users','listener,children,groups,office,trainer,admin',1),
('w7','Chat','Team Chat spaces','Placeholder for Google Chat spaces per circle. Same boundary: connection/logistics/learning, never client discussion.','https://workspace.google.com/products/chat/','Placeholder — Dave to connect','message-circle','listener,children,groups,office,trainer,admin',1),
('w8','Forms','Volunteer forms','Placeholder for Forms: availability, training feedback, expenses shape. Responses restricted to office/Dave; no safeguarding case details.','https://workspace.google.com/products/forms/','Placeholder — Dave to connect','clipboard-list','listener,children,groups,office,trainer,admin',1),
('w9','Gmail','Weekly digest email','Placeholder for a calm Gmail digest from the portal board/calendar/polls. Opt-in, no noisy notifications, no client material.','https://workspace.google.com/products/gmail/','Placeholder — Dave to connect','mail','listener,children,groups,office,trainer,admin',1);
-- Actual dummy Workspace links (29 Dec 2026). No sensitive data.
UPDATE workspace_links SET href='https://drive.google.com/drive/folders/1pAoKSuyTEtz8GUvsFOoQeZfodoTh3bQO', status='Live dummy folder — shared with Dave charity account' WHERE product='Drive';
UPDATE workspace_links SET href='https://docs.google.com/document/d/1ATbUwKiPep7_KfTXH0B58u_jW-2Pv9_6aLv8nGui2NM/edit?usp=drivesdk', status='Live dummy Doc — welcome pack' WHERE product='Docs';
UPDATE workspace_links SET href='https://docs.google.com/spreadsheets/d/1RnRCJsj1nSlL2U4W2xSjdzRh3Q7tWoYv-w8rJwfpyEs/edit?usp=drivesdk', status='Live dummy Sheet — rota & resources' WHERE product='Sheets';
UPDATE workspace_links SET href='https://www.google.com/calendar/event?eid=NzByNTJ0ZmkwZGszZXFwaWo5djZzbnE2azggNmU5MmIyOWU3YTliMzMwNjE0MDg0ODcxOGViMTk2OGVkNWI4MDVhOGQwY2ZhYzU5OGZkZTcxZDMxNmI1OTFjNEBn', status='Live dummy calendar event — shared with Dave' WHERE product='Calendar';
UPDATE workspace_links SET href='https://meet.google.com/nrd-ehep-fxy', status='Live dummy Meet link on supervision event' WHERE product='Meet';
UPDATE workspace_links SET href='https://docs.google.com/forms/d/e/1FAIpQLSe8rN3HJRLcOHkiuM81nHV8RS-HHQgxQ7WbmrI3jucbiF6g8g/viewform', status='Live dummy Form — availability' WHERE product='Forms';
UPDATE workspace_links SET href='https://mail.google.com/mail/u/0/#drafts', status='Live dummy digest draft in Jon Gmail — not sent' WHERE product='Gmail';
UPDATE workspace_links SET status='Placeholder — Dave to create charity group' WHERE product='Groups';
UPDATE workspace_links SET status='Placeholder — Dave to create Chat spaces' WHERE product='Chat';
