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
