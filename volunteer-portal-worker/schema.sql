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
