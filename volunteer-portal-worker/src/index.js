/* BCS volunteer/training portal API — Jon-side proof, dummy data only.
   Private content is served only after server-side Google ID-token
   verification (JWKS signature, audience, issuer, expiry, verified email)
   against the Jon/Dave allowlist. Role preview is a Jon/Dave preview
   selector, not a real permission: every allowlisted account may preview
   every role until Dave confirms real roles. No real personal, client or
   safeguarding-case data belongs here. */
import { handbookForRole, validateHandbookCompletion } from "./handbook.js";

const GOOGLE_CLIENT_ID = "117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com";
const ALLOWED_EMAILS = new Set(["jlscott.uk@gmail.com", "davescott121@gmail.com", "davescott@bereavementcareandsupport.co.uk", "jonscott@bereavementcareandsupport.co.uk"]);
const ALLOWED_ORIGINS = new Set(["https://bcs-charity.github.io", "https://new.bereavementcareandsupport.co.uk", "https://bereavementcareandsupport.co.uk"]);
const ROLES = new Set(["listener", "children", "groups", "office", "trainer", "admin"]);
const PORTAL_URL = "https://bcs-charity.github.io/bcs-prototypes/mockup-prototype/volunteers.html";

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

function cors(req) {
  const origin = req.headers.get("Origin") || "";
  return ALLOWED_ORIGINS.has(origin)
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin" }
    : {};
}
const json = (req, body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", ...cors(req) },
});
const roleOf = url => { const r = url.searchParams.get("role") || "listener"; return ROLES.has(r) ? r : "listener"; };
const forRole = (rows, role) => role === "admin" ? rows : rows.filter(r => String(r.roles || "").split(",").includes(role));
const clean = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
/* Safeguarding boundary for community posts: connection, learning and
   logistics only. Reject obvious identifiers/contact details so the
   board can never become a client-discussion space. */
function boundaryProblem(text) {
  const t = String(text || "");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) return "Please do not post email addresses. Use the office route for contact details.";
  if (/(\+?44|0)\s?\d[\d\s-]{8,}\d/.test(t)) return "Please do not post phone numbers. Use the office route for contact details.";
  if (/\b\d{3}\s?\d{3}\s?\d{4}\b/.test(t)) return "That looks like an NHS number. Never post client identifiers here.";
  if (/\b(client|patient|case)\s+(name|details|notes|address)\b/i.test(t)) return "No client discussion here. Use supervision or the safeguarding route.";
  return "";
}
async function audit(env, email, action, detail = "") {
  try { await env.DB.prepare("INSERT INTO audit_log (email, action, detail, created_at) VALUES (?, ?, ?, ?)")
    .bind(email, action, String(detail).slice(0, 300), new Date().toISOString()).run(); } catch { /* audit must not break portal */ }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    if (path === "/" && req.method === "GET") {
      return new Response(`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Bereavement Care volunteers portal</title></head><body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem;line-height:1.6"><h1>Volunteers portal</h1><p>This address is the authenticated portal service. It holds no public content and serves dummy prototype data only to approved Google accounts.</p><p><a href="${PORTAL_URL}">Open the volunteers login</a></p></body></html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } });
    }
    if (path === "/api/health" && req.method === "GET") return json(req, { ok: true, service: "bcs-volunteer-portal", dummyData: true, auth: "google-allowlist" });
    if (!path.startsWith("/api/")) return json(req, { ok: false, error: "not found" }, 404);

    const pay = await verifyGoogle(req);
    if (!pay) return json(req, { ok: false, error: "unauthorised" }, 401);
    const email = String(pay.email).toLowerCase();
    const role = roleOf(url);

    if (path === "/api/me" && req.method === "GET") return json(req, { ok: true, email, roles: [...ROLES], dummyData: true });

    if (path === "/api/workspace-bridge/health" && req.method === "GET") {
      const configured = Boolean(env.BCS_WORKSPACE_BRIDGE_URL && env.BRIDGE_TOKEN);
      if (!configured) return json(req, { ok: false, configured: false, error: "workspace bridge not configured" }, 503);
      try {
        const r = await fetch(env.BCS_WORKSPACE_BRIDGE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "health", token: env.BRIDGE_TOKEN }),
        });
        const bridge = await r.json().catch(() => ({}));
        await audit(env, email, "workspace_bridge.health", bridge.ok ? "ok" : "failed");
        return json(req, { ok: Boolean(bridge.ok), configured: true, dummyData: true,
          service: bridge.service || "bcs-volunteer-workspace-bridge" }, bridge.ok ? 200 : 502);
      } catch {
        await audit(env, email, "workspace_bridge.health", "unreachable");
        return json(req, { ok: false, configured: true, error: "workspace bridge unreachable" }, 502);
      }
    }

    if (path === "/api/portal" && req.method === "GET") {
      const q = sql => env.DB.prepare(sql).all().then(r => r.results).catch(() => []);
      const [sessions, courses, resources, policies, updates, contacts, team, announcements,
        threads, posts, circles, shoutouts, polls, options, myVotes, swaps, comments, docs, notifications, workspace] = await Promise.all([
        q("SELECT * FROM sessions ORDER BY starts_at"),
        q("SELECT * FROM courses ORDER BY title"),
        q("SELECT * FROM resources ORDER BY title"),
        q("SELECT * FROM policies ORDER BY title"),
        q("SELECT * FROM updates ORDER BY posted_at DESC"),
        q("SELECT * FROM contacts ORDER BY title"),
        q("SELECT * FROM team_members ORDER BY name"),
        q("SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC"),
        q("SELECT * FROM threads ORDER BY created_at DESC"),
        q("SELECT * FROM thread_posts ORDER BY created_at"),
        q("SELECT * FROM circles ORDER BY title"),
        q("SELECT * FROM shoutouts ORDER BY created_at DESC"),
        q("SELECT * FROM polls ORDER BY closes_at"),
        q("SELECT * FROM poll_options ORDER BY id"),
        env.DB.prepare("SELECT poll_id, option_id FROM poll_votes WHERE email = ?").bind(email).all().then(r => r.results).catch(() => []),
        q("SELECT * FROM swaps ORDER BY created_at DESC"),
        q("SELECT * FROM resource_comments ORDER BY created_at DESC"),
        q("SELECT * FROM collab_docs ORDER BY title"),
        q("SELECT * FROM notifications ORDER BY created_at DESC"),
        q("SELECT * FROM workspace_links ORDER BY id"),
      ]);
      await audit(env, email, "portal.view", "role=" + role);
      const myVote = Object.fromEntries(myVotes.map(v => [v.poll_id, v.option_id]));
      return json(req, { ok: true, email, role, dummyData: true,
        sessions: forRole(sessions, role), courses: forRole(courses, role),
        resources: forRole(resources, role), policies,
        updates: forRole(updates, role), contacts: forRole(contacts, role),
        team: forRole(team, role), announcements: forRole(announcements, role),
        threads: forRole(threads, role).map(t => ({ ...t, posts: posts.filter(x => x.thread_id === t.id) })),
        circles: forRole(circles, role), shoutouts,
        polls: forRole(polls, role).map(pl => ({ ...pl, options: options.filter(o => o.poll_id === pl.id), myVote: myVote[pl.id] || null })),
        swaps, comments, docs: forRole(docs, role), notifications: forRole(notifications, role), workspace: forRole(workspace, role) });
    }

    if (path === "/api/poster" && req.method === "POST") {
      let body; try { body = await req.json(); } catch { return json(req, { ok: false, error: "invalid json" }, 400); }
      const action = ["generate", "print"].includes(body.action) ? body.action : "";
      const language = ["en", "ro", "gu", "pa", "ta", "ur", "pl", "ar"].includes(body.language) ? body.language : "";
      const size = ["A4", "A5"].includes(body.size) ? body.size : "";
      const destination = clean(body.destination, 40);
      const group = clean(body.group, 80);
      const venue = clean(body.venue, 120);
      if (!action || !language || !size || !destination) return json(req, { ok: false, error: "choose poster language, size and destination" }, 400);
      const problem = boundaryProblem(venue + " " + group);
      if (problem) return json(req, { ok: false, error: problem }, 422);
      await audit(env, email, "poster." + action, [size, language, destination, group || "no-group", venue || "general"].join(" · "));
      return json(req, { ok: true, dummyData: true, message: action === "print" ? "Poster print audit-logged (dummy prototype)." : "Poster generated and audit-logged (dummy prototype)." });
    }

    if (path === "/api/community" && req.method === "POST") {
      let body; try { body = await req.json(); } catch { return json(req, { ok: false, error: "invalid json" }, 400); }
      const author = clean(pay.name || "Jon/Dave preview", 60) + " (preview)";
      const title = clean(body.title, 120), text = clean(body.body, 800);
      const problem = boundaryProblem(title + " " + text);
      if (problem) return json(req, { ok: false, error: problem }, 422);
      const now = new Date().toISOString();
      const allRoles = "listener,children,groups,office,trainer,admin";
      try {
        if (body.type === "announcement") {
          if (!title || !text) return json(req, { ok: false, error: "Add a title and message." }, 400);
          const r = await env.DB.prepare("INSERT INTO announcements (author,title,body,kind,roles,pinned,created_at) VALUES (?,?,?,?,?,0,?)")
            .bind(author, title, text, clean(body.kind, 30) || "Board", allRoles, now).run();
          await audit(env, email, "community.announcement", title);
          return json(req, { ok: true, id: r.meta.last_row_id, message: "Posted to the dummy team board." });
        }
        if (body.type === "thread") {
          if (!title || !text) return json(req, { ok: false, error: "Add a title and opening message." }, 400);
          const id = "t" + Date.now().toString(36);
          await env.DB.prepare("INSERT INTO threads (id,title,topic,author,body,roles,created_at) VALUES (?,?,?,?,?,?,?)")
            .bind(id, title, clean(body.topic, 40) || "Team discussion", author, text, allRoles, now).run();
          await audit(env, email, "community.thread", title);
          return json(req, { ok: true, id, message: "Discussion started (dummy data)." });
        }
        if (body.type === "reply") {
          if (!text || !/^[a-z0-9]+$/i.test(String(body.thread_id || ""))) return json(req, { ok: false, error: "Write a reply first." }, 400);
          const r = await env.DB.prepare("INSERT INTO thread_posts (thread_id,author,body,created_at) VALUES (?,?,?,?)")
            .bind(body.thread_id, author, text, now).run();
          await audit(env, email, "community.reply", String(body.thread_id));
          return json(req, { ok: true, id: r.meta.last_row_id, message: "Reply posted (dummy data)." });
        }
        if (body.type === "shoutout") {
          const recipient = clean(body.recipient, 80);
          if (!recipient || !text) return json(req, { ok: false, error: "Say who you are thanking and why." }, 400);
          const bad = boundaryProblem(recipient); if (bad) return json(req, { ok: false, error: bad }, 422);
          const r = await env.DB.prepare("INSERT INTO shoutouts (author,recipient,body,created_at) VALUES (?,?,?,?)")
            .bind(author, recipient, text, now).run();
          await audit(env, email, "community.shoutout", recipient);
          return json(req, { ok: true, id: r.meta.last_row_id, message: "Shoutout posted (dummy data)." });
        }
        if (body.type === "heart") {
          const id = Number(body.id); if (!id) return json(req, { ok: false, error: "missing shoutout" }, 400);
          await env.DB.prepare("UPDATE shoutouts SET hearts = hearts + 1 WHERE id = ?").bind(id).run();
          await audit(env, email, "community.heart", String(id));
          return json(req, { ok: true, message: "Thanks sent." });
        }
        if (body.type === "swap") {
          if (!title || !text) return json(req, { ok: false, error: "Add a title and details." }, 400);
          const kind = ["Cover request", "Offer", "Swap"].includes(body.kind) ? body.kind : "Offer";
          const r = await env.DB.prepare("INSERT INTO swaps (author,kind,title,detail,when_label,created_at) VALUES (?,?,?,?,?,?)")
            .bind(author, kind, title, text, clean(body.when_label, 80) || "To agree", now).run();
          await audit(env, email, "community.swap", kind + ": " + title);
          return json(req, { ok: true, id: r.meta.last_row_id, message: "Posted to calendar swaps (dummy data). No real rota changed." });
        }
        if (body.type === "comment") {
          if (!text || !/^[a-z0-9-]+$/i.test(String(body.resource_id || ""))) return json(req, { ok: false, error: "Write a comment first." }, 400);
          const r = await env.DB.prepare("INSERT INTO resource_comments (resource_id,author,body,created_at) VALUES (?,?,?,?)")
            .bind(body.resource_id, author, text, now).run();
          await audit(env, email, "community.resource_comment", String(body.resource_id));
          return json(req, { ok: true, id: r.meta.last_row_id, message: "Comment posted (dummy data)." });
        }
        if (body.type === "workspace") {
          const product = clean(body.product, 40);
          if (!product) return json(req, { ok: false, error: "missing product" }, 400);
          await audit(env, email, "workspace.placeholder_open", product);
          return json(req, { ok: true, message: "Placeholder only — Dave connects the charity Workspace destination later. No sensitive data." });
        }
        if (body.type === "vote") {
          const pollId = clean(body.poll_id, 40), optionId = clean(body.option_id, 40);
          const opt = await env.DB.prepare("SELECT id FROM poll_options WHERE id = ? AND poll_id = ?").bind(optionId, pollId).first();
          if (!opt) return json(req, { ok: false, error: "Choose an option." }, 400);
          const prev = await env.DB.prepare("SELECT option_id FROM poll_votes WHERE poll_id = ? AND email = ?").bind(pollId, email).first();
          if (prev && prev.option_id !== optionId)
            await env.DB.prepare("UPDATE poll_options SET votes = MAX(votes - 1, 0) WHERE id = ?").bind(prev.option_id).run();
          if (!prev || prev.option_id !== optionId)
            await env.DB.prepare("UPDATE poll_options SET votes = votes + 1 WHERE id = ?").bind(optionId).run();
          await env.DB.prepare("INSERT INTO poll_votes (poll_id,option_id,email,created_at) VALUES (?,?,?,?) ON CONFLICT(poll_id,email) DO UPDATE SET option_id = excluded.option_id")
            .bind(pollId, optionId, email, now).run();
          await audit(env, email, "community.vote", pollId);
          return json(req, { ok: true, message: "Vote counted (dummy poll)." });
        }
      } catch (e) { return json(req, { ok: false, error: "community store unavailable" }, 503); }
      return json(req, { ok: false, error: "unknown community action" }, 400);
    }

    if (path === "/api/handbook" && req.method === "GET") {
      await audit(env, email, "handbook.view", "role=" + role);
      return json(req, handbookForRole(role));
    }

    if (path === "/api/handbook/complete" && req.method === "POST") {
      let body; try { body = await req.json(); } catch { return json(req, { ok: false, error: "invalid json" }, 400); }
      const result = validateHandbookCompletion(body);
      if (!result.ok) return json(req, result, 400);
      await audit(env, email, "handbook.complete", `${result.scenarioId}: best ${result.best}/${result.steps}, caution ${result.caution}, unsafe ${result.unsafe}, notice ${result.noticeBest}/${result.noticeTotal}, overconfident ${result.overconfident}`);
      return json(req, { ...result, dummyData: true, message: "Dummy scenario completion recorded in the audit log. No real case details were sent." });
    }

    if (path === "/api/resources" && req.method === "GET") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase().slice(0, 80);
      const tag = (url.searchParams.get("tag") || "all").trim().toLowerCase().slice(0, 40);
      const { results } = await env.DB.prepare("SELECT * FROM resources ORDER BY title").all();
      const list = forRole(results, role).filter(r =>
        (tag === "all" || String(r.tags).split(",").includes(tag)) &&
        (!q || (r.title + " " + r.detail + " " + r.tags).toLowerCase().includes(q)));
      return json(req, { ok: true, role, q, tag, count: list.length, resources: list });
    }

    if (path === "/api/availability" && req.method === "POST") {
      let body; try { body = await req.json(); } catch { return json(req, { ok: false, error: "invalid json" }, 400); }
      const days = Array.isArray(body.days) ? body.days.filter(d => ["Monday", "Wednesday", "Thursday", "Group days"].includes(d)) : [];
      const interest = String(body.interest || "").slice(0, 80);
      const note = String(body.note || "").slice(0, 500);
      const preview = ROLES.has(body.role) ? body.role : role;
      if (!days.length || !interest) return json(req, { ok: false, error: "choose at least one day and an interest" }, 400);
      const created = new Date().toISOString();
      const res = await env.DB.prepare("INSERT INTO availability (email, role_preview, days, interest, note, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(email, preview, days.join(", "), interest, note, created).run();
      await audit(env, email, "availability.submit", preview + ": " + interest + " on " + days.join(", "));
      return json(req, { ok: true, id: res.meta.last_row_id, dummyData: true, message: "Dummy availability saved in the prototype portal. No real rota has been changed." });
    }

    if (path === "/api/audit" && req.method === "GET") {
      const { results } = await env.DB.prepare("SELECT id, email, action, detail, created_at FROM audit_log ORDER BY id DESC LIMIT 50").all();
      const avail = await env.DB.prepare("SELECT id, email, role_preview, days, interest, created_at FROM availability ORDER BY id DESC LIMIT 20").all();
      return json(req, { ok: true, audit: results, availability: avail.results });
    }

    if (path.startsWith("/api/files/") && req.method === "GET") {
      const key = decodeURIComponent(path.slice("/api/files/".length));
      if (!/^[a-z0-9][a-z0-9-]*\.txt$/.test(key)) return json(req, { ok: false, error: "not found" }, 404);
      const obj = await env.FILES.get(key);
      if (!obj) return json(req, { ok: false, error: "not found" }, 404);
      await audit(env, email, "file.download", key);
      return new Response(obj.body, { headers: { "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${key}"`, "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow", ...cors(req) } });
    }

    return json(req, { ok: false, error: "not found" }, 404);
  },
};
