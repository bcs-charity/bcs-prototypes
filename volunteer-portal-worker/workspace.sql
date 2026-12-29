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
