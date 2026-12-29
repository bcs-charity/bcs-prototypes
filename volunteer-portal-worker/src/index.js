/* BCS volunteer/training portal API — Jon-side proof, dummy data only.
   Private content is served only after server-side Google ID-token
   verification (JWKS signature, audience, issuer, expiry, verified email)
   against the Jon/Dave allowlist. Role preview is a Jon/Dave preview
   selector, not a real permission: every allowlisted account may preview
   every role until Dave confirms real roles. No real personal, client or
   safeguarding-case data belongs here. */
const GOOGLE_CLIENT_ID = "117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com";
const ALLOWED_EMAILS = new Set(["jlscott.uk@gmail.com", "davescott121@gmail.com", "davescott@bereavementcareandsupport.co.uk"]);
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

    if (path === "/api/portal" && req.method === "GET") {
      const [sessions, courses, resources, policies, updates, contacts] = await Promise.all([
        env.DB.prepare("SELECT * FROM sessions ORDER BY starts_at").all(),
        env.DB.prepare("SELECT * FROM courses ORDER BY title").all(),
        env.DB.prepare("SELECT * FROM resources ORDER BY title").all(),
        env.DB.prepare("SELECT * FROM policies ORDER BY title").all(),
        env.DB.prepare("SELECT * FROM updates ORDER BY posted_at DESC").all(),
        env.DB.prepare("SELECT * FROM contacts ORDER BY title").all(),
      ]);
      await audit(env, email, "portal.view", "role=" + role);
      return json(req, { ok: true, email, role, dummyData: true,
        sessions: forRole(sessions.results, role), courses: forRole(courses.results, role),
        resources: forRole(resources.results, role), policies: policies.results,
        updates: forRole(updates.results, role), contacts: forRole(contacts.results, role) });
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
